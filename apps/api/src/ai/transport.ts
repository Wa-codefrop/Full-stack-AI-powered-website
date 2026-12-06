import { z } from 'zod';
import { ApiError } from '../domain.js';
import type { AiProvider } from '@competencyprep/contracts';
import type { ProviderTransport, ProviderReply } from './types.js';

const textPart = z.object({ type: z.string().optional(), text: z.string().optional() });
const responsesReply = z.object({
  output: z.array(z.object({ content: z.array(textPart).optional() })),
  usage: z
    .object({ input_tokens: z.number().optional(), output_tokens: z.number().optional() })
    .optional(),
});
const chatReply = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string().nullable() }) })),
  usage: z
    .object({ prompt_tokens: z.number().optional(), completion_tokens: z.number().optional() })
    .optional(),
});
const geminiReply = z.object({
  candidates: z.array(
    z.object({
      content: z
        .object({
          parts: z.array(
            z.object({ text: z.string().optional(), thought: z.boolean().optional() }),
          ),
        })
        .optional(),
    }),
  ),
  usageMetadata: z
    .object({
      promptTokenCount: z.number().optional(),
      candidatesTokenCount: z.number().optional(),
      thoughtsTokenCount: z.number().optional(),
    })
    .optional(),
});
const anthropicReply = z.object({
  content: z.array(textPart),
  usage: z
    .object({ input_tokens: z.number().optional(), output_tokens: z.number().optional() })
    .optional(),
});
const tokens = (value: number | undefined) =>
  value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : null;

export function decodeReply(provider: AiProvider, payload: unknown): ProviderReply {
  let text: string, input: number | undefined, output: number | undefined;
  switch (provider.protocol) {
    case 'openai-responses': {
      const d = responsesReply.parse(payload);
      text = d.output
        .flatMap((item) => item.content ?? [])
        .filter((p) => p.type === 'output_text')
        .map((p) => p.text ?? '')
        .join('');
      input = d.usage?.input_tokens;
      output = d.usage?.output_tokens;
      break;
    }
    case 'openai-chat': {
      const d = chatReply.parse(payload);
      text = d.choices[0]?.message.content ?? '';
      input = d.usage?.prompt_tokens;
      output = d.usage?.completion_tokens;
      break;
    }
    case 'gemini': {
      const d = geminiReply.parse(payload);
      text = (d.candidates[0]?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? '')
        .join('');
      input = d.usageMetadata?.promptTokenCount;
      output = d.usageMetadata?.candidatesTokenCount;
      if (output !== undefined) output += d.usageMetadata?.thoughtsTokenCount ?? 0;
      break;
    }
    case 'anthropic': {
      const d = anthropicReply.parse(payload);
      text = d.content
        .filter((p) => p.type === 'text')
        .map((p) => p.text ?? '')
        .join('');
      input = d.usage?.input_tokens;
      output = d.usage?.output_tokens;
      break;
    }
  }
  if (!text.trim() || text.length > 32000) throw new Error('Provider did not return bounded text.');
  return { text, inputTokens: tokens(input), outputTokens: tokens(output) };
}

export function buildRequest(
  provider: AiProvider,
  key: string,
  model: string,
  prompt: string,
  maxOutputTokens = 512,
  temperature?: 0,
) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  let path: string, body: object;
  switch (provider.protocol) {
    case 'openai-responses':
      path = '/responses';
      headers.Authorization = `Bearer ${key}`;
      body = { model, input: prompt, max_output_tokens: maxOutputTokens, store: false };
      break;
    case 'openai-chat':
      path = '/chat/completions';
      headers.Authorization = `Bearer ${key}`;
      body = {
        model,
        messages: [{ role: 'user', content: prompt }],
        max_tokens: maxOutputTokens,
        stream: false,
      };
      break;
    case 'gemini':
      path = `/models/${encodeURIComponent(model)}:generateContent`;
      headers['x-goog-api-key'] = key;
      body = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens },
      };
      break;
    case 'anthropic':
      path = '/messages';
      headers['x-api-key'] = key;
      headers['anthropic-version'] = '2026-10-21';
      body = { model, max_tokens: maxOutputTokens, messages: [{ role: 'user', content: prompt }] };
      break;
  }
  if (temperature !== undefined) {
    if (provider.protocol === 'gemini')
      body = { ...body, generationConfig: { maxOutputTokens, temperature } };
    else body = { ...body, temperature };
  }
  return { url: provider.baseUrl + path, headers, body };
}

export function providerTransport(fetcher: typeof fetch = fetch): ProviderTransport {
  return async (provider, key, model, prompt, options) => {
    const request = buildRequest(
      provider,
      key,
      model,
      prompt,
      options?.maxOutputTokens ?? 512,
      options?.temperature,
    );
    try {
      const response = await fetcher(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(request.body),
        redirect: 'error',
        signal: AbortSignal.timeout(options?.timeoutMs ?? 15000),
      });
      if (!response.ok) {
        await response.body?.cancel();
        if (response.status === 401 || response.status === 403)
          throw new ApiError(
            502,
            'AI_AUTH_REJECTED',
            'The provider rejected this key or model access. Check your credentials and permissions.',
          );
        if (response.status === 429)
          throw new ApiError(
            503,
            'AI_PROVIDER_LIMIT',
            'The provider is rate-limited or out of quota. Check its usage limits.',
          );
        throw new ApiError(
          502,
          'AI_PROVIDER_REJECTED',
          'The provider could not run this test. Check the model name and API compatibility.',
        );
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Empty response.');
      const chunks: Uint8Array[] = [];
      let size = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 262144) {
          await reader.cancel();
          throw new Error('Response exceeded bound.');
        }
        chunks.push(value);
      }
      return decodeReply(provider, JSON.parse(Buffer.concat(chunks).toString('utf8')));
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        502,
        'AI_CONNECTION_FAILED',
        'The AI connection timed out or returned an unsupported response. Check the provider and model, then try again.',
      );
    }
  };
}

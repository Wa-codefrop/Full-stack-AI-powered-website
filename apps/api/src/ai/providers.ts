import { z } from 'zod';
import { aiProtocolSchema, type AiProvider } from '@competencyprep/contracts';

const entry = z
  .object({
    id: z.string().regex(/^[a-z][a-z0-9-]{0,47}$/),
    label: z.string().trim().min(1).max(80),
    protocol: aiProtocolSchema,
    baseUrl: z.string().url(),
  })
  .strict();
const defaults: AiProvider[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    protocol: 'openai-responses',
    baseUrl: 'https://api.openai.com/v1',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    protocol: 'openai-chat',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  { id: 'groq', label: 'Groq', protocol: 'openai-chat', baseUrl: 'https://api.groq.com/openai/v1' },
];

// Endpoints are operator configuration, never arbitrary request parameters or AI output.
export function providerRegistry(customJson: string | undefined, local: boolean): AiProvider[] {
  const custom = customJson ? z.array(entry).max(20).parse(JSON.parse(customJson)) : [];
  const providers = [...defaults, ...custom];
  if (new Set(providers.map((p) => p.id)).size !== providers.length)
    throw new Error('Duplicate AI provider id.');
  for (const provider of providers) {
    const url = new URL(provider.baseUrl);
    const localHttp =
      local &&
      url.protocol === 'http:' &&
      ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname);
    if (
      (!localHttp && url.protocol !== 'https:') ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      throw new Error(
        'AI endpoints require HTTPS, or explicit loopback HTTP in local development.',
      );
    provider.baseUrl = provider.baseUrl.replace(/\/$/, '');
  }
  return providers;
}

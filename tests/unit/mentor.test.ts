import { describe, it, expect } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  mentorCreateSchema,
  mentorGenerateSchema,
  mentorReplySchema,
  mentorSubmitSchema,
  mentorConsentUpdateSchema,
  mentorActions,
} from '../../packages/contracts/src/index.js';
import {
  targetStage,
  validateReply,
  gradePractice,
  billedTokens,
  limits,
} from '../../apps/api/src/mentor/policy.js';
import { MentorContent, MentorDiagram } from '../../apps/web/src/pages/mentor/content.js';
import { MathNotation } from '../../apps/web/src/pages/mentor/math.js';
import { lessonInput, lessonSession, lessonReply } from '../fixtures/mentor.js';

describe('mentor contracts, stages, formative practice and safe rendering', () => {
  it('requires strict owner-free request and consent fields', () => {
    const input = lessonInput(lessonSession().mapId);
    expect(mentorCreateSchema.parse(input)).toEqual(input);
    for (const extra of [
      { uid: 'other' },
      { score: 100 },
      { stage: 5 },
      { model: 'client-chosen' },
      { url: 'https://elsewhere.test' },
    ])
      expect(mentorCreateSchema.safeParse({ ...input, ...extra }).success).toBe(false);
    expect(
      mentorCreateSchema.safeParse({ ...input, consent: { ...input.consent, notes: true } })
        .success,
    ).toBe(false);
    expect(
      mentorConsentUpdateSchema.safeParse({
        expectedRevision: 0,
        consent: { ...input.consent, notes: true },
      }).success,
    ).toBe(false);
    expect(
      mentorGenerateSchema.safeParse({
        expectedRevision: 0,
        action: 'next',
        prompt: 'read other records',
      }).success,
    ).toBe(false);
    expect(
      mentorSubmitSchema.safeParse({
        expectedRevision: 0,
        answers: [0, 0, 0],
        practicalAnswer: '',
        score: 100,
      }).success,
    ).toBe(false);
  });
  it('owns the five-stage order and refuses checkpoint bypass', () => {
    const s = lessonSession();
    for (let stage = 0; stage < 5; stage++)
      expect(targetStage({ ...s, stage }, 'next')).toBe(stage + 1);
    expect(() => targetStage({ ...s, stage: 5 }, 'next')).toThrow('Submit the checkpoint');
    expect(() => targetStage(s, 'simpler')).toThrow('Start the lesson');
    expect(() => targetStage({ ...s, stage: 5 }, 'code')).toThrow('Checkpoint answers');
    expect(() => targetStage(s, 'reteach')).toThrow('failed practice');
    expect(() => targetStage(s, 'feedback')).toThrow('Submit the checkpoint');
    for (const action of mentorActions.filter((a) => !['next', 'reteach', 'feedback'].includes(a)))
      expect(targetStage({ ...s, stage: 2 }, action)).toBe(2);
    expect(() => targetStage({ ...s, turns: Array(30).fill({}) }, 'next')).toThrow(
      '30 saved responses',
    );
    const checkpoint = {
      questions: [],
      practical: 'Test',
      result: {
        answers: [0, 1, 2],
        practicalAnswer: 'Example',
        correct: 0,
        total: 3,
        needsPractice: true,
        feedback: [],
        submittedAt: s.createdAt,
      },
    };
    expect(targetStage({ ...s, stage: 5, checkpoint }, 'reteach')).toBe(1);
    expect(targetStage({ ...s, stage: 5, checkpoint }, 'feedback')).toBe(6);
  });
  it('rejects wrong-stage, injected fields, unknown citations and malformed diagrams', () => {
    expect(validateReply(JSON.stringify(lessonReply()), 1, ['curriculum:topic-1'])).toEqual(
      lessonReply(),
    );
    for (const text of [
      'not-json',
      JSON.stringify({ ...lessonReply(), uid: 'other' }),
      JSON.stringify({ ...lessonReply(), citations: ['file:other-owner'] }),
      JSON.stringify(lessonReply(5)),
    ])
      expect(() => validateReply(text, 1, ['curriculum:topic-1'])).toThrow('invalid lesson');
    expect(() => validateReply(JSON.stringify(lessonReply()), 5, ['curriculum:topic-1'])).toThrow(
      'invalid lesson',
    );
    expect(
      mentorReplySchema.safeParse({
        ...lessonReply(),
        diagram: {
          nodes: [
            { id: 'a', label: 'one' },
            { id: 'a', label: 'two' },
          ],
          edges: [],
        },
      }).success,
    ).toBe(false);
    expect(
      mentorReplySchema.safeParse({
        ...lessonReply(),
        diagram: { nodes: [], edges: [{ from: 'a', to: 'b', label: 'x' }] },
      }).success,
    ).toBe(false);
  });
  it('grades only submitted MCQs and labels retry at the 80 percent boundary', () => {
    const q = lessonReply(5).questions!;
    expect(() =>
      gradePractice(q, { expectedRevision: 0, answers: [0], practicalAnswer: 'x' }, 'now'),
    ).toThrow('every checkpoint');
    expect(
      gradePractice(q, { expectedRevision: 0, answers: [0, 0, 0], practicalAnswer: 'x' }, 'now'),
    ).toMatchObject({ correct: 3, total: 3, needsPractice: false });
    expect(
      gradePractice(q, { expectedRevision: 0, answers: [0, 1, 0], practicalAnswer: 'x' }, 'now'),
    ).toMatchObject({ correct: 2, needsPractice: true });
    expect(
      gradePractice(
        [...q, ...q.slice(0, 2)],
        { expectedRevision: 0, answers: [0, 0, 0, 0, 1], practicalAnswer: 'x' },
        'now',
      ).needsPractice,
    ).toBe(false);
  });
  it.each([
    [null, 3],
    [3, null],
    [-1, 3],
    [3, -1],
    [1.5, 3],
    [3, 1.5],
    [1, 99999],
    [99999, 1],
  ])('retains conservative tokens for ambiguous usage %s %s', (input, output) =>
    expect(billedTokens(input, output, 3000)).toBe(3000),
  );
  it('reconciles valid bounded usage', () => {
    expect(billedTokens(0, 0, 3000)).toBe(0);
    expect(billedTokens(2000, 1000, 3000)).toBe(3000);
    expect(billedTokens(100, 20, 3000)).toBe(120);
    expect(limits.inputTokens + limits.outputTokens).toBe(10240);
  });
  it('renders AI markup, code, diagrams and math as safe inert elements', () => {
    const markup = renderToStaticMarkup(
      h(MentorContent, {
        text:
          lessonReply().markdown +
          '\n- **Bold** and `code`\n- Plain\n$$\\frac{x^2}{2}$$\n```js\nalert(1)',
      }),
    );
    expect(markup).toContain('&lt;script&gt;');
    expect(markup).not.toContain('<script');
    expect(markup).not.toContain('<img');
    expect(markup).not.toContain('<a ');
    expect(markup).toContain('<table>');
    expect(markup).toContain('<strong>Bold</strong>');
    expect(markup).toContain('<mfrac>');
    const d = renderToStaticMarkup(
      h(MentorDiagram, {
        diagram: {
          nodes: [
            { id: 'a', label: '<svg onload=bad>' },
            { id: 'b', label: 'Second' },
          ],
          edges: [{ from: 'a', to: 'b', label: '<script>' }],
        },
      }),
    );
    expect(d).not.toContain('onload="');
    expect(d).toContain('&lt;script&gt;');
    expect(d).toContain('Second');
  });
  it('bounds mathematical notation and keeps unknown commands literal', () => {
    for (const source of [
      '\\sqrt{x_2}+\\pi',
      '\\unknown{<script>}',
      'x'.repeat(600),
      '{}',
      '{'.repeat(20) + 'x',
      '\\frac',
      '$$',
    ]) {
      const html = renderToStaticMarkup(h(MathNotation, { source, block: true }));
      expect(html).not.toContain('<script>');
    }
    expect(
      renderToStaticMarkup(h(MathNotation, { source: Array(300).fill('x +').join('') })),
    ).toContain('<mtext>');
  });
});

describe('mentor complete structured checkpoint contracts', () => {
  it('accepts explicit complete consent and a valid private checkpoint, and rejects repeated options', () => {
    const input = lessonInput(lessonSession().mapId),
      consent = {
        external: true,
        preferences: true,
        memory: true,
        notes: true,
        conversation: true,
      };
    expect(mentorCreateSchema.parse({ ...input, consent }).consent).toEqual(consent);
    expect(mentorConsentUpdateSchema.parse({ expectedRevision: 2, consent }).consent.notes).toBe(
      true,
    );
    expect(mentorReplySchema.parse(lessonReply(5)).questions).toHaveLength(3);
    expect(
      validateReply(JSON.stringify(lessonReply(5)), 5, ['curriculum:topic-1']).questions,
    ).toHaveLength(3);
    const bad = lessonReply(5);
    bad.questions![0]!.options = ['same', 'same', 'same', 'same'];
    expect(mentorReplySchema.safeParse(bad).success).toBe(false);
    expect(
      mentorReplySchema.safeParse({
        ...lessonReply(),
        diagram: {
          nodes: [{ id: 'a', label: 'A' }],
          edges: [{ from: 'a', to: 'missing', label: 'bad' }],
        },
      }).success,
    ).toBe(false);
  });
});

import { providerTransport } from '../../apps/api/src/ai/transport.js';
describe('bounded mentor provider transport', () => {
  it.each(['openai-responses', 'openai-chat', 'gemini', 'anthropic'] as const)(
    'retains protocol-specific output bounds for %s',
    async (protocol) => {
      const provider = {
        id: 'synthetic',
        label: 'Synthetic',
        protocol,
        baseUrl: 'https://synthetic.invalid/v1',
      };
      let sent: Record<string, unknown> = {};
      const payload =
        protocol === 'openai-responses'
          ? {
              output: [{ content: [{ type: 'output_text', text: '{}' }] }],
              usage: { input_tokens: 10, output_tokens: 20 },
            }
          : protocol === 'openai-chat'
            ? {
                choices: [{ message: { content: '{}' } }],
                usage: { prompt_tokens: 10, completion_tokens: 20 },
              }
            : protocol === 'gemini'
              ? {
                  candidates: [
                    {
                      content: {
                        parts: [{ text: 'private thinking', thought: true }, { text: '{}' }],
                      },
                    },
                  ],
                  usageMetadata: {
                    promptTokenCount: 10,
                    candidatesTokenCount: 15,
                    thoughtsTokenCount: 5,
                  },
                }
              : {
                  content: [{ type: 'text', text: '{}' }],
                  usage: { input_tokens: 10, output_tokens: 20 },
                };
      const transport = providerTransport(async (_url, options) => {
        sent = JSON.parse(String(options?.body));
        expect(options?.redirect).toBe('error');
        return new Response(JSON.stringify(payload));
      });
      expect(
        await transport(provider, 'synthetic-key', 'synthetic-model', 'bounded mentor prompt', {
          maxOutputTokens: 2048,
          timeoutMs: 45000,
        }),
      ).toEqual({ text: '{}', inputTokens: 10, outputTokens: 20 });
      expect(
        protocol === 'gemini'
          ? (sent.generationConfig as Record<string, unknown>).maxOutputTokens
          : protocol === 'openai-responses'
            ? sent.max_output_tokens
            : sent.max_tokens,
      ).toBe(2048);
    },
  );
});

it('requires fresh, distinct checkpoint scenario text, including normalized repeats from prior practice', () => {
  const reply = lessonReply(5);
  reply.questions![1]!.question = reply.questions![0]!.question;
  expect(() => validateReply(JSON.stringify(reply), 5, ['curriculum:topic-1'])).toThrow(
    'invalid lesson',
  );
  const next = lessonReply(5);
  expect(() =>
    validateReply(
      JSON.stringify(next),
      5,
      ['curriculum:topic-1'],
      [next.questions![0]!.question.toUpperCase()],
    ),
  ).toThrow('invalid lesson');
  expect(
    validateReply(JSON.stringify(next), 5, ['curriculum:topic-1'], ['A different earlier scenario'])
      .questions,
  ).toHaveLength(3);
});

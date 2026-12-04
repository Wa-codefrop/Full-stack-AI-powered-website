import { randomBytes } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import pino from 'pino';
import { credentialVault } from '../../apps/api/src/ai/vault.js';
import { providerRegistry } from '../../apps/api/src/ai/providers.js';
import { aiIntegrationService } from '../../apps/api/src/ai/service.js';
import { providerTransport, buildRequest, decodeReply } from '../../apps/api/src/ai/transport.js';
import type { IntegrationRepository, StoredIntegration } from '../../apps/api/src/ai/types.js';
import { createApp } from '../../apps/api/src/app.js';
import { loadConfig } from '../../apps/api/src/config.js';
import type { Identity, ProfileRepository } from '../../apps/api/src/domain.js';
import { aiIntegrationInputSchema } from '../../packages/contracts/src/ai.js';

const owner: Identity = {
  uid: 'owner-a',
  email: 'a@example.test',
  emailVerified: true,
  displayName: 'A',
  authTime: 1,
  capabilities: [],
};
const other = { ...owner, uid: 'owner-b' };
const providers = providerRegistry(undefined, true);
const input = {
  providerId: 'openai',
  model: 'text-model',
  apiKey: 'synthetic-provider-credential',
  consent: true as const,
};
function setup(withVault = true) {
  const data = new Map<string, StoredIntegration>();
  const repository: IntegrationRepository = {
    read: vi.fn(async (uid) => data.get(uid) ?? null),
    save: vi.fn(async (uid, change) => {
      const value = change(data.get(uid) ?? null);
      data.set(uid, value);
      return value;
    }),
    remove: vi.fn(async (uid) => {
      data.delete(uid);
    }),
    reserveProbe: vi.fn(async () => true),
    markTested: vi.fn(async (uid, id, at) => {
      const value = data.get(uid);
      if (!value || value.configurationId !== id) return false;
      value.testedAt = at;
      return true;
    }),
  };
  const vault = credentialVault(randomBytes(32).toString('base64'));
  const transport = vi.fn(async () => ({ text: 'OK', inputTokens: 1, outputTokens: 1 }));
  const service = aiIntegrationService({
    providers,
    repository,
    vault: withVault ? vault : undefined,
    transport,
  });
  return { data, repository, vault, transport, service };
}
describe('AI credential security and owner policy', () => {
  it('encrypts using unique IVs and rejects cross-owner, cross-provider and tampered ciphertext', () => {
    const vault = credentialVault(randomBytes(32).toString('base64'));
    const a = vault.seal('a', 'p', input.apiKey),
      b = vault.seal('a', 'p', input.apiKey);
    expect(a.ciphertext).not.toBe(b.ciphertext);
    expect(JSON.stringify(a)).not.toContain(input.apiKey);
    expect(vault.open('a', 'p', a)).toBe(input.apiKey);
    expect(() => vault.open('b', 'p', a)).toThrow();
    expect(() => vault.open('a', 'other', a)).toThrow();
    expect(() =>
      vault.open('a', 'p', { ...a, ciphertext: Buffer.from('changed').toString('base64') }),
    ).toThrow();
    expect(() => credentialVault('invalid')).toThrow();
    expect(() => vault.open('a', 'p', { ...a, version: 2 as 1 })).toThrow();
  });
  it('never returns the key, isolates users, persists model changes and deletes credentials', async () => {
    const { service, data, vault } = setup();
    const state = await service.save(owner, input);
    expect(state.integration?.model).toBe(input.model);
    expect(JSON.stringify(state)).not.toContain(input.apiKey);
    expect(JSON.stringify(state)).not.toContain('ciphertext');
    expect((await service.state(other)).integration).toBeNull();
    const previous = data.get(owner.uid)!;
    await service.save(owner, { providerId: 'openai', model: 'next-model', consent: true });
    expect(
      vault.open(owner.uid, 'openai|https://api.openai.com/v1', data.get(owner.uid)!.credential),
    ).toBe(input.apiKey);
    expect(data.get(owner.uid)!.configurationId).not.toBe(previous.configurationId);
    await service.remove(other);
    expect((await service.state(owner)).integration).not.toBeNull();
    await service.remove(owner);
    expect((await service.state(owner)).integration).toBeNull();
  });
  it('requires verification, consent, valid provider/model and a key for a new provider', async () => {
    const { service } = setup();
    await expect(service.save({ ...owner, emailVerified: false }, input)).rejects.toMatchObject({
      status: 403,
    });
    await expect(service.probe({ ...owner, emailVerified: false })).rejects.toMatchObject({
      status: 403,
    });
    expect(aiIntegrationInputSchema.safeParse({ ...input, consent: false }).success).toBe(false);
    expect(
      aiIntegrationInputSchema.safeParse({ ...input, baseUrl: 'http://169.254.169.254' }).success,
    ).toBe(false);
    expect(
      aiIntegrationInputSchema.safeParse({ ...input, model: '../model?key=bad' }).success,
    ).toBe(false);
    expect(
      aiIntegrationInputSchema.safeParse({ ...input, apiKey: 'header\r\ninjection' }).success,
    ).toBe(false);
    await expect(service.save(owner, { ...input, providerId: 'unknown' })).rejects.toMatchObject({
      status: 400,
    });
    await expect(
      service.save(owner, { providerId: 'gemini', model: 'model', consent: true }),
    ).rejects.toMatchObject({ code: 'API_KEY_REQUIRED' });
  });
  it('fails closed without a vault and exposes availability without credentials', async () => {
    const { service } = setup(false);
    expect((await service.state(owner)).available).toBe(false);
    await expect(service.save(owner, input)).rejects.toMatchObject({ status: 503 });
    await expect(service.probe(owner)).rejects.toMatchObject({ status: 503 });
  });
  it('tests only the owner configuration and does not send profile fields', async () => {
    const { service, transport } = setup();
    await service.save(owner, input);
    await expect(service.probe(other)).rejects.toMatchObject({ code: 'AI_NOT_CONFIGURED' });
    const result = await service.probe(owner);
    expect(result.connected).toBe(true);
    const args = transport.mock.calls[0] as unknown as unknown[];
    expect(args[1]).toBe(input.apiKey);
    expect(args[3]).not.toContain(owner.email);
    expect((await service.state(owner)).integration?.testedAt).toBeTruthy();
  });
  it('blocks probe quota and unavailable credentials before provider calls', async () => {
    const { service, repository, transport, data } = setup();
    await service.save(owner, input);
    vi.mocked(repository.reserveProbe).mockResolvedValueOnce(false);
    await expect(service.probe(owner)).rejects.toMatchObject({ status: 429 });
    data.get(owner.uid)!.credential.tag = randomBytes(16).toString('base64');
    await expect(service.probe(owner)).rejects.toMatchObject({ code: 'AI_CREDENTIAL_UNAVAILABLE' });
    expect(transport).not.toHaveBeenCalled();
  });
  it('rejects stale results even after disconnect and reconnect reset the numeric revision', async () => {
    const { service, transport } = setup();
    await service.save(owner, input);
    transport.mockImplementationOnce(async () => {
      await service.remove(owner);
      await service.save(owner, { ...input, model: 'different' });
      return { text: 'OK', inputTokens: 1, outputTokens: 1 };
    });
    await expect(service.probe(owner)).rejects.toMatchObject({ code: 'AI_CONFIGURATION_CHANGED' });
    expect((await service.state(owner)).integration?.testedAt).toBeNull();
  });
  it('requires saving a fresh key when an operator changes an endpoint', async () => {
    const { service, data, transport } = setup();
    await service.save(owner, input);
    data.get(owner.uid)!.baseUrl = 'https://old.example.test/v1';
    await expect(service.probe(owner)).rejects.toMatchObject({ code: 'AI_ENDPOINT_CHANGED' });
    await expect(
      service.save(owner, { providerId: 'openai', model: 'model', consent: true }),
    ).rejects.toMatchObject({ code: 'API_KEY_REQUIRED' });
    expect(transport).not.toHaveBeenCalled();
  });
});
describe('provider compatibility and bounded network transport', () => {
  const cases = [
    [
      'openai',
      {
        output: [{ content: [{ type: 'output_text', text: 'OK' }] }],
        usage: { input_tokens: 2, output_tokens: 1 },
      },
    ],
    [
      'openrouter',
      {
        choices: [{ message: { content: 'OK' } }],
        usage: { prompt_tokens: 2, completion_tokens: 1 },
      },
    ],
    [
      'gemini',
      {
        candidates: [
          { content: { parts: [{ text: 'private thought', thought: true }, { text: 'OK' }] } },
        ],
        usageMetadata: { promptTokenCount: 2, candidatesTokenCount: 1 },
      },
    ],
    [
      'anthropic',
      { content: [{ type: 'text', text: 'OK' }], usage: { input_tokens: 2, output_tokens: 1 } },
    ],
  ] as const;
  it.each(cases)('uses the %s protocol and parses a text response', async (id, payload) => {
    const provider = providers.find((p) => p.id === id)!;
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(payload)));
    const result = await providerTransport(fetcher)(provider, input.apiKey, 'model-name', 'test');
    expect(result).toEqual({ text: 'OK', inputTokens: 2, outputTokens: 1 });
    const [, options] = fetcher.mock.calls[0]!;
    expect(options?.redirect).toBe('error');
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(String(options?.body))).toMatchObject(
      id === 'gemini'
        ? { generationConfig: { maxOutputTokens: 512 } }
        : id === 'openai'
          ? { max_output_tokens: 512, store: false }
          : { max_tokens: 512 },
    );
    const built = buildRequest(provider, input.apiKey, 'model/name', 'test');
    expect(built.url).not.toContain(input.apiKey);
    if (id === 'gemini') expect(built.url).toContain('model%2Fname:generateContent');
  });
  it.each([400, 401, 403, 429, 500])(
    'sanitizes provider failure %s without returning provider bodies',
    async (status) => {
      const fetcher = vi
        .fn<typeof fetch>()
        .mockResolvedValue(new Response(input.apiKey, { status }));
      await expect(
        providerTransport(fetcher)(providers[0]!, input.apiKey, 'model', 'test'),
      ).rejects.toMatchObject({
        status: status === 429 ? 503 : 502,
        message: expect.not.stringContaining(input.apiKey),
      });
    },
  );
  it('rejects invalid JSON, blank text, oversized replies, network failures and missing bodies', async () => {
    for (const response of [
      new Response('invalid'),
      new Response('{}'),
      new Response('x'.repeat(262145)),
      new Response(null),
    ]) {
      const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response);
      await expect(
        providerTransport(fetcher)(providers[0]!, input.apiKey, 'model', 'test'),
      ).rejects.toMatchObject({ code: 'AI_CONNECTION_FAILED' });
    }
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new Error(`network ${input.apiKey}`));
    const failure = providerTransport(fetcher)(providers[0]!, input.apiKey, 'model', 'test');
    await expect(failure).rejects.toMatchObject({
      code: 'AI_CONNECTION_FAILED',
      message: expect.not.stringContaining(input.apiKey),
    });
    expect(() => decodeReply(providers[0]!, { output: [] })).toThrow();
  });
  it('permits only configured endpoints, rejects duplicates/credentials and rejects nonlocal HTTP', () => {
    const custom = {
      id: 'custom',
      label: 'Custom service',
      protocol: 'openai-chat',
      baseUrl: 'https://models.example.test/v1/',
    };
    expect(providerRegistry(JSON.stringify([custom]), false).at(-1)?.baseUrl).toBe(
      'https://models.example.test/v1',
    );
    expect(() => providerRegistry(JSON.stringify([{ ...custom, id: 'openai' }]), true)).toThrow();
    for (const baseUrl of [
      'http://example.test',
      'https://name:password@example.test',
      'https://example.test?key=secret',
      'https://example.test/#fragment',
    ])
      expect(() => providerRegistry(JSON.stringify([{ ...custom, baseUrl }]), true)).toThrow();
    expect(
      providerRegistry(JSON.stringify([{ ...custom, baseUrl: 'http://127.0.0.1:8181/v1' }]), true),
    ).toHaveLength(6);
    expect(() =>
      providerRegistry(JSON.stringify([{ ...custom, baseUrl: 'http://127.0.0.1:8181/v1' }]), false),
    ).toThrow();
    expect(() => providerRegistry('not json', true)).toThrow();
  });
});
describe('AI settings HTTP boundary', () => {
  it('rejects uid/URL injection, requires auth and never logs credentials', async () => {
    let logs = '';
    const { service } = setup();
    const profiles = { consume: async () => true } as unknown as ProfileRepository;
    const app = createApp({
      config: loadConfig({ APP_ENV: 'test' }),
      profiles,
      aiIntegrations: service,
      identities: {
        verify: async (token) => (token === 'b' ? other : owner),
        revoke: async () => {},
      },
      logger: pino(
        { level: 'info' },
        {
          write(chunk) {
            logs += chunk;
          },
        },
      ),
    });
    expect((await request(app).get('/api/v1/me/ai-integration')).status).toBe(401);
    expect(
      (
        await request(app)
          .put('/api/v1/me/ai-integration')
          .auth('a', { type: 'bearer' })
          .send({ ...input, uid: other.uid })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .put('/api/v1/me/ai-integration')
          .auth('a', { type: 'bearer' })
          .send(input)
      ).status,
    ).toBe(200);
    const read = await request(app)
      .get('/api/v1/me/ai-integration?uid=owner-a')
      .auth('b', { type: 'bearer' });
    expect(read.body.data.integration).toBeNull();
    expect(
      (
        await request(app)
          .post('/api/v1/me/ai-integration/test')
          .auth('a', { type: 'bearer' })
          .send({ prompt: 'private' })
      ).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/v1/me/ai-integration/test')
          .auth('a', { type: 'bearer' })
          .send({})
      ).status,
    ).toBe(200);
    expect(
      (await request(app).delete('/api/v1/me/ai-integration').auth('a', { type: 'bearer' })).status,
    ).toBe(200);
    expect(logs).not.toContain(input.apiKey);
  });
});

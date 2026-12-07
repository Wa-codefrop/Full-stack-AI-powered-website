import { ownerTransport, type AiAccess } from '../ai/access.js';
import type { AiProvider, AiIntegrationState, AiIntegrationInput } from '@competencyprep/contracts';
import { randomUUID } from 'node:crypto';
import { ApiError, type Identity } from '../domain.js';
import type {
  AiIntegrationService,
  CredentialVault,
  IntegrationRepository,
  ProviderTransport,
  StoredIntegration,
} from './types.js';

export function aiIntegrationService(dependencies: {
  providers: AiProvider[];
  repository: IntegrationRepository;
  vault?: CredentialVault;
  transport: ProviderTransport;
  access?: AiAccess;
  now?: () => Date;
}): AiIntegrationService {
  const { providers, repository, vault, transport, now = () => new Date() } = dependencies;
  function providerFor(id: string) {
    const provider = providers.find((p) => p.id === id);
    if (!provider)
      throw new ApiError(400, 'PROVIDER_UNAVAILABLE', 'Choose an available AI provider.');
    return provider;
  }
  function requireVault() {
    if (!vault)
      throw new ApiError(
        503,
        'AI_UNAVAILABLE',
        'AI connections are unavailable. Contact your administrator.',
      );
    return vault;
  }
  function requireVerified(identity: Identity) {
    if (!identity.emailVerified)
      throw new ApiError(
        403,
        'EMAIL_UNVERIFIED',
        'Verify your email before connecting an AI provider.',
      );
  }
  function stateFor(value: StoredIntegration | null): AiIntegrationState {
    return {
      available: !!vault,
      providers,
      integration: value
        ? {
            providerId: value.providerId,
            model: value.model,
            configured: true,
            revision: value.revision,
            updatedAt: value.updatedAt,
            testedAt: value.testedAt,
          }
        : null,
    };
  }
  return {
    async state(identity) {
      return stateFor(await repository.read(identity.uid));
    },
    async save(identity: Identity, input: AiIntegrationInput) {
      requireVerified(identity);
      const secureVault = requireVault();
      const provider = providerFor(input.providerId);
      const value = await repository.save(identity.uid, (current) => {
        const reuse = current?.providerId === provider.id && current.baseUrl === provider.baseUrl;
        if (!input.apiKey && !reuse)
          throw new ApiError(
            400,
            'API_KEY_REQUIRED',
            'Enter an API key when connecting a new provider.',
          );
        return {
          configurationId: randomUUID(),
          providerId: provider.id,
          baseUrl: provider.baseUrl,
          model: input.model,
          credential: input.apiKey
            ? secureVault.seal(identity.uid, `${provider.id}|${provider.baseUrl}`, input.apiKey)
            : current!.credential,
          revision: (current?.revision ?? 0) + 1,
          updatedAt: now().toISOString(),
          testedAt: null,
        };
      });
      return stateFor(value);
    },
    async remove(identity) {
      await repository.remove(identity.uid);
    },
    async probe(identity) {
      requireVerified(identity);
      const secureVault = requireVault();
      const current = await repository.read(identity.uid);
      if (!current) throw new ApiError(409, 'AI_NOT_CONFIGURED', 'Save an AI connection first.');
      const provider = providerFor(current.providerId);
      if (provider.baseUrl !== current.baseUrl)
        throw new ApiError(
          409,
          'AI_ENDPOINT_CHANGED',
          'This provider changed. Save its API key again before testing.',
        );
      if (!(await repository.reserveProbe(identity.uid)))
        throw new ApiError(
          429,
          'AI_TEST_LIMIT',
          'Wait 30 seconds between tests. A maximum of 20 tests is allowed per day.',
        );
      let key: string;
      try {
        key = secureVault.open(
          identity.uid,
          `${provider.id}|${provider.baseUrl}`,
          current.credential,
        );
      } catch {
        throw new ApiError(
          503,
          'AI_CREDENTIAL_UNAVAILABLE',
          'Your saved API key is unavailable. Save it again.',
        );
      }
      await ownerTransport(dependencies.access, identity.uid, transport)(
        provider,
        key,
        current.model,
        'Reply with the single word OK. This is a connection test.',
      );
      const testedAt = now().toISOString();
      if (!(await repository.markTested(identity.uid, current.configurationId, testedAt)))
        throw new ApiError(
          409,
          'AI_CONFIGURATION_CHANGED',
          'Your connection changed during the test. Test the current configuration again.',
        );
      return { connected: true, testedAt, providerId: provider.id, model: current.model };
    },
  };
}

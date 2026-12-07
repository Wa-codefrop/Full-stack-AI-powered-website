import type {
  AiIntegrationInput,
  AiProtocol,
  AiProvider,
  AiIntegrationState,
} from '@competencyprep/contracts';
import type { Identity } from '../domain.js';

export type EncryptedCredential = { version: 1; iv: string; tag: string; ciphertext: string };
export type StoredIntegration = {
  configurationId: string;
  providerId: string;
  baseUrl: string;
  model: string;
  credential: EncryptedCredential;
  revision: number;
  updatedAt: string;
  testedAt: string | null;
};
export interface IntegrationRepository {
  read(uid: string): Promise<StoredIntegration | null>;
  save(
    uid: string,
    update: (current: StoredIntegration | null) => StoredIntegration,
  ): Promise<StoredIntegration>;
  remove(uid: string): Promise<void>;
  reserveProbe(uid: string): Promise<boolean>;
  markTested(uid: string, configurationId: string, at: string): Promise<boolean>;
}
export interface CredentialVault {
  seal(uid: string, providerId: string, key: string): EncryptedCredential;
  open(uid: string, providerId: string, envelope: EncryptedCredential): string;
}
export type ProviderReply = {
  text: string;
  inputTokens: number | null;
  outputTokens: number | null;
};
export type ProviderTransport = (
  provider: AiProvider,
  key: string,
  model: string,
  prompt: string,
  options?: { maxOutputTokens: number; timeoutMs: number; temperature?: 0 },
) => Promise<ProviderReply>;
export interface AiIntegrationService {
  state(identity: Identity): Promise<AiIntegrationState>;
  save(identity: Identity, input: AiIntegrationInput): Promise<AiIntegrationState>;
  remove(identity: Identity): Promise<void>;
  probe(
    identity: Identity,
  ): Promise<{ connected: true; testedAt: string; providerId: string; model: string }>;
}
export type ProviderConfiguration = {
  id: string;
  label: string;
  protocol: AiProtocol;
  baseUrl: string;
};

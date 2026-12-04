import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { AppConfig } from '../config.js';

export function vaultKey(config: AppConfig): string | undefined {
  if (config.AI_CREDENTIAL_ENCRYPTION_KEY) return config.AI_CREDENTIAL_ENCRYPTION_KEY;
  if (!config.local) return undefined;
  const directory = '.local/credentials';
  const path = `${directory}/ai-vault.key`;
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  try {
    writeFileSync(path, randomBytes(32).toString('base64'), { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (!(error && typeof error === 'object' && 'code' in error && error.code === 'EEXIST'))
      throw error;
  }
  return readFileSync(path, 'utf8').trim();
}

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { CredentialVault } from './types.js';

export function credentialVault(encodedKey: string): CredentialVault {
  const key = Buffer.from(encodedKey, 'base64');
  if (key.length !== 32 || key.toString('base64') !== encodedKey)
    throw new Error('Credential encryption requires a canonical base64 32-byte key.');
  const aad = (uid: string, provider: string) =>
    Buffer.from(JSON.stringify(['ai-integration-v1', uid, provider]));
  return {
    seal(uid, providerId, secret) {
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', key, iv);
      cipher.setAAD(aad(uid, providerId));
      const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);
      return {
        version: 1,
        iv: iv.toString('base64'),
        tag: cipher.getAuthTag().toString('base64'),
        ciphertext: ciphertext.toString('base64'),
      };
    },
    open(uid, providerId, envelope) {
      if (envelope.version !== 1) throw new Error('Unsupported credential version.');
      const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(envelope.iv, 'base64'));
      decipher.setAAD(aad(uid, providerId));
      decipher.setAuthTag(Buffer.from(envelope.tag, 'base64'));
      return Buffer.concat([
        decipher.update(Buffer.from(envelope.ciphertext, 'base64')),
        decipher.final(),
      ]).toString('utf8');
    },
  };
}

import { createHash } from 'node:crypto';
import type { Firestore } from 'firebase-admin/firestore';
import type { IntegrationRepository, StoredIntegration } from './types.js';
import { z } from 'zod';

const storedSchema = z
  .object({
    configurationId: z.string().uuid(),
    providerId: z.string(),
    baseUrl: z.string().url(),
    model: z.string(),
    revision: z.number().int().positive(),
    updatedAt: z.string().datetime(),
    testedAt: z.string().datetime().nullable(),
    credential: z
      .object({
        version: z.literal(1),
        iv: z.string().length(16),
        tag: z.string().length(24),
        ciphertext: z.string().min(1).max(6000),
      })
      .strict(),
  })
  .strict();
function decode(data: unknown): StoredIntegration | null {
  return data === undefined ? null : storedSchema.parse(data);
}

export function integrationRepository(db: Firestore): IntegrationRepository {
  const record = (uid: string) =>
    db.collection('users').doc(encodeURIComponent(uid)).collection('private').doc('aiIntegration');
  return {
    async read(uid) {
      return decode((await record(uid).get()).data());
    },
    async save(uid, update) {
      return db.runTransaction(async (transaction) => {
        const ref = record(uid);
        const current = decode((await transaction.get(ref)).data());
        const value = update(current ?? null);
        transaction.set(ref, value);
        return value;
      });
    },
    async remove(uid) {
      await record(uid).delete();
    },
    async reserveProbe(uid) {
      const now = Date.now();
      const id = createHash('sha256').update(`ai-probe:${uid}`).digest('hex');
      const ref = db.collection('aiProbeWindows').doc(id);
      return db.runTransaction(async (transaction) => {
        const data = (await transaction.get(ref)).data();
        const sameDay = data?.day === Math.floor(now / 86400000);
        const count = sameDay ? Number(data?.count ?? 0) : 0;
        if ((data?.nextAt ?? 0) > now || count >= 20) return false;
        transaction.set(ref, {
          day: Math.floor(now / 86400000),
          count: count + 1,
          nextAt: now + 30000,
        });
        return true;
      });
    },
    async markTested(uid, configurationId, at) {
      return db.runTransaction(async (transaction) => {
        const ref = record(uid);
        const current = decode((await transaction.get(ref)).data());
        if (!current || current.configurationId !== configurationId) return false;
        transaction.update(ref, { testedAt: at });
        return true;
      });
    },
  };
}

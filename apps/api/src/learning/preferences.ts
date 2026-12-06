import type { Firestore } from 'firebase-admin/firestore';
import {
  preferencesStateSchema,
  type PreferencesState,
  type PreferencesUpdate,
} from '@competencyprep/contracts';
import { ApiError } from '../domain.js';

export interface PreferencesRepository {
  get(uid: string): Promise<PreferencesState>;
  replace(uid: string, input: PreferencesUpdate): Promise<PreferencesState>;
}
export function preferencesRepository(
  db: Firestore,
  now = () => new Date().toISOString(),
): PreferencesRepository {
  const ref = (uid: string) =>
    db
      .collection('users')
      .doc(encodeURIComponent(uid))
      .collection('private')
      .doc('learningPreferences');
  const empty = (): PreferencesState => ({ revision: 0, preferences: {}, updatedAt: null });
  return {
    async get(uid) {
      const doc = await ref(uid).get();
      return doc.exists ? preferencesStateSchema.parse(doc.data()) : empty();
    },
    async replace(uid, input) {
      return db.runTransaction(async (tx) => {
        const doc = await tx.get(ref(uid));
        const previous = doc.exists ? preferencesStateSchema.parse(doc.data()) : empty();
        if (previous.revision !== input.expectedRevision)
          throw new ApiError(
            409,
            'REVISION_CONFLICT',
            'Your preferences changed elsewhere. Reload before saving.',
          );
        const next = preferencesStateSchema.parse({
          revision: previous.revision + 1,
          preferences: input.preferences,
          ...(previous.diagnostic ? { diagnostic: previous.diagnostic } : {}),
          updatedAt: now(),
        });
        tx.set(ref(uid), next);
        return next;
      });
    },
  };
}

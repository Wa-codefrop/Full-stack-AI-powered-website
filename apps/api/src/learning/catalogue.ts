import type { Firestore } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';
import { curriculumSchema, type Curriculum } from '@competencyprep/contracts';
import { ApiError, type Identity } from '../domain.js';
import { curriculumVersion, sourceCurricula } from './curricula.js';

export interface CurriculumCatalogue {
  list(): Promise<{ id: string; version: string; title: string }[]>;
  get(id: string, version: string): Promise<Curriculum>;
  publish(identity: Identity, curriculum: Curriculum, requestId: string): Promise<Curriculum>;
}
export function curriculumCatalogue(db: Firestore): CurriculumCatalogue {
  const versions = db.collection('curriculumVersions');
  const ref = (id: string, version: string) =>
    versions.doc(
      createHash('sha256')
        .update(JSON.stringify([id, version]))
        .digest('hex'),
    );
  return {
    async list() {
      const docs = await versions.orderBy('publishedAt', 'desc').limit(50).get();
      return [
        ...sourceCurricula,
        ...docs.docs.map((d) => curriculumSchema.parse(d.data().curriculum)),
      ].map(({ id, version, title }) => ({ id, version, title }));
    },
    async get(id, version) {
      if (sourceCurricula.some((c) => c.id === id)) return curriculumVersion(id, version);
      const doc = await ref(id, version).get();
      if (!doc.exists) throw new ApiError(404, 'NOT_FOUND', 'Curriculum version not found.');
      return curriculumSchema.parse(doc.data()!.curriculum);
    },
    async publish(identity, curriculum, requestId) {
      if (!identity.emailVerified || !identity.capabilities.includes('curriculum:publish'))
        throw new ApiError(
          403,
          'FORBIDDEN',
          'Curriculum publication requires a verified editor capability.',
        );
      if (sourceCurricula.some((c) => c.id === curriculum.id))
        throw new ApiError(
          409,
          'RESERVED_CURRICULUM',
          'Source-reviewed NSCT versions use the reviewed repository import workflow.',
        );
      // Administrative additions cannot impersonate a reviewed source import.
      if (
        curriculum.sourceAuthenticityVerified ||
        curriculum.courses.some(
          (c) =>
            c.source.provenance !== 'administrator' ||
            c.topics.some((t) => t.source.provenance !== 'administrator'),
        )
      )
        throw new ApiError(
          400,
          'SOURCE_REVIEW_REQUIRED',
          'Administrative versions must label their source as administrator supplied.',
        );
      await db.runTransaction(async (tx) => {
        const doc = await tx.get(ref(curriculum.id, curriculum.version));
        if (doc.exists)
          throw new ApiError(
            409,
            'VERSION_EXISTS',
            'Published versions are immutable. Choose a new version.',
          );
        const publishedAt = new Date().toISOString();
        tx.create(ref(curriculum.id, curriculum.version), { curriculum, publishedAt });
        tx.create(db.collection('auditEvents').doc(), {
          actorId: identity.uid,
          action: 'curriculum.publish',
          requestId,
          createdAt: publishedAt,
          outcome: 'success',
          curriculumId: curriculum.id,
          version: curriculum.version,
        });
      });
      return curriculum;
    },
  };
}

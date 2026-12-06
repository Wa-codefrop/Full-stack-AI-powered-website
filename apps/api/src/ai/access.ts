import { randomUUID } from 'node:crypto';
import type { Firestore, Transaction } from 'firebase-admin/firestore';
import { z } from 'zod';
import { ApiError } from '../domain.js';
import type { ProviderTransport } from './types.js';

const gateSchema = z
  .object({
    writing: z.object({ id: z.string().uuid(), deadline: z.number().int() }).nullable(),
    leases: z.array(z.object({ id: z.string().uuid(), deadline: z.number().int() })).max(8),
  })
  .strict();
// The same document fences writing issuance and every outbound provider request.
export function aiAccess(db: Firestore, now = () => new Date()) {
  const ref = (uid: string) =>
    db.collection('users').doc(encodeURIComponent(uid)).collection('private').doc('aiAccess');
  const decode = (data: unknown) => {
    const result = gateSchema.safeParse(data ?? { writing: null, leases: [] });
    if (!result.success)
      throw new ApiError(503, 'AI_GATE_UNAVAILABLE', 'AI access is temporarily unavailable.');
    return result.data;
  };
  function allowed(gate: z.infer<typeof gateSchema>, at: number) {
    if (gate.writing && gate.writing.deadline > at)
      throw new ApiError(
        423,
        'WRITING_AI_LOCKED',
        'AI access is unavailable during your prompt-writing phase.',
      );
  }
  return {
    async assertAllowed(uid: string) {
      allowed(decode((await ref(uid).get()).data()), now().getTime());
    },
    // Read first, invoke the returned writer only after the caller has finished all transaction reads.
    async stageWriting(tx: Transaction, uid: string, id: string, deadline: number) {
      const gate = decode((await tx.get(ref(uid))).data()),
        at = now().getTime();
      if (gate.writing?.id !== id) allowed(gate, at);
      if (gate.leases.some((l) => l.deadline > at))
        throw new ApiError(
          409,
          'AI_REQUEST_ACTIVE',
          'Wait for your current AI request before starting prompt writing.',
        );
      return () => tx.set(ref(uid), { writing: { id, deadline }, leases: [] });
    },
    async stageEndWriting(tx: Transaction, uid: string, id: string) {
      const gate = decode((await tx.get(ref(uid))).data());
      return () => {
        if (gate.writing?.id === id) tx.set(ref(uid), { ...gate, writing: null });
      };
    },
    async run<T>(uid: string, work: () => Promise<T>): Promise<T> {
      const id = randomUUID();
      await db.runTransaction(async (tx) => {
        const gate = decode((await tx.get(ref(uid))).data()),
          at = now().getTime();
        allowed(gate, at);
        const leases = gate.leases.filter((l) => l.deadline > at);
        if (leases.length >= 8)
          throw new ApiError(429, 'AI_REQUEST_LIMIT', 'Too many AI requests are active.');
        // All production transports are bounded to at most 45 seconds. A two-minute
        // lease outlives HTTP cancellation, including a process crash.
        tx.set(ref(uid), { writing: null, leases: [...leases, { id, deadline: at + 120000 }] });
      });
      try {
        return await work();
      } finally {
        await db.runTransaction(async (tx) => {
          const gate = decode((await tx.get(ref(uid))).data());
          tx.set(ref(uid), { ...gate, leases: gate.leases.filter((l) => l.id !== id) });
        });
      }
    },
  };
}
export type AiAccess = ReturnType<typeof aiAccess>;
export function ownerTransport(
  access: AiAccess | undefined,
  uid: string,
  transport: ProviderTransport,
): ProviderTransport {
  return (...args) => (access ? access.run(uid, () => transport(...args)) : transport(...args));
}

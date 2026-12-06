import { it, expect } from 'vitest';
import { assessmentRecordDigest } from '../../apps/api/src/assessments/record-digest.js';
it('preserves integrity across Firestore map ordering without changing array or exact-response meaning', () => {
  const a = {
      task: { indicators: { 'C1.c': 'scientific basis', 'C1.a': 'subsystems' }, rubric: 'v1' },
      answers: [
        { id: 'b', text: '  🙂 response\n' },
        { id: 'a', text: '\ud800' },
      ],
    },
    b = {
      answers: [
        { text: '  🙂 response\n', id: 'b' },
        { text: '\ud800', id: 'a' },
      ],
      task: { rubric: 'v1', indicators: { 'C1.a': 'subsystems', 'C1.c': 'scientific basis' } },
    };
  expect(assessmentRecordDigest(a)).toBe(assessmentRecordDigest(b));
  expect(assessmentRecordDigest(a)).not.toBe(
    assessmentRecordDigest({ ...a, answers: [...a.answers].reverse() }),
  );
  expect(assessmentRecordDigest('\ud800')).not.toBe(assessmentRecordDigest('�'));
  expect(assessmentRecordDigest('response')).not.toBe(assessmentRecordDigest(' response'));
  expect(new Set([null, 0, false, ''].map(assessmentRecordDigest)).size).toBe(4);
});

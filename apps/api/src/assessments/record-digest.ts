import { createHash } from 'node:crypto';

// Firestore map field order is not an integrity boundary. Preserve array/text order,
// including lone UTF-16 surrogates through JSON escaping, but sort every map's keys.
// Existing attempt digests remain unchanged; this format is for new M05 records only.
export function assessmentRecordDigest(value: unknown): string {
  function ordered(input: unknown): unknown {
    if (Array.isArray(input)) return input.map(ordered);
    if (input !== null && typeof input === 'object') {
      const object = input as Record<string, unknown>;
      return Object.fromEntries(
        Object.keys(object)
          .sort()
          .map((key) => [key, ordered(object[key])]),
      );
    }
    return input;
  }
  return createHash('sha256')
    .update(JSON.stringify(ordered(value)))
    .digest('hex');
}

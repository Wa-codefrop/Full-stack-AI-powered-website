import { signOut } from 'firebase/auth';
import type { ApiEnvelope } from '@competencyprep/contracts';
import { auth } from './firebase';

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw new Error('Please sign in again.');
  const response = await fetch(`/api/v1${path}`, {
    ...options,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const body = (await response.json()) as ApiEnvelope<T> & { error?: { message?: string } };
  if (!response.ok) {
    if (response.status === 401) await signOut(auth);
    throw new Error(body.error?.message ?? 'The request could not be completed.');
  }
  return body.data;
}

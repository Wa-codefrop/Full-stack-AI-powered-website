import { signOut } from 'firebase/auth';
import type { ApiEnvelope } from '@competencyprep/contracts';
import { auth } from './firebase';

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const owner = auth.currentUser;
  const token = await owner?.getIdToken();
  if (!owner || !token) throw new Error('Please sign in again.');
  if (auth.currentUser?.uid !== owner.uid)
    throw new Error('Your session changed. Please try again.');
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
  // A response from the previous account cannot populate private UI state or sign
  // out a newly selected account while a request is still in flight.
  if (auth.currentUser?.uid !== owner.uid)
    throw new Error('Your session changed. Please try again.');
  if (!response.ok) {
    if (response.status === 401) await signOut(auth);
    throw new Error(body.error?.message ?? 'The request could not be completed.');
  }
  return body.data;
}

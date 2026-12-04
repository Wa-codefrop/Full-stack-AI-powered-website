import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';

const { auth, signOut } = vi.hoisted(() => ({
  auth: { currentUser: null as null | { uid: string; getIdToken: () => Promise<string> } },
  signOut: vi.fn(async () => {}),
}));
vi.mock('../../apps/web/src/lib/firebase', () => ({ auth }));
vi.mock('firebase/auth', () => ({ signOut }));
import { api } from '../../apps/web/src/lib/api.js';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  auth.currentUser = { uid: 'synthetic-owner-a', getIdToken: async () => 'synthetic-token' };
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
describe('account-bound browser requests', () => {
  it('requires a current identity and sends a fresh bearer token with no-store', async () => {
    auth.currentUser = null;
    await expect(api('/me')).rejects.toThrow('sign in');
    expect(fetchMock).not.toHaveBeenCalled();
    auth.currentUser = { uid: 'synthetic-owner-a', getIdToken: async () => 'synthetic-token' };
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ data: { displayName: 'Synthetic' } }), { status: 200 }),
    );
    expect(await api('/me')).toEqual({ displayName: 'Synthetic' });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/v1/me',
      expect.objectContaining({
        cache: 'no-store',
        headers: expect.objectContaining({ Authorization: 'Bearer synthetic-token' }),
      }),
    );
  });
  it('discards an old-account response and does not sign out a new account', async () => {
    let finish!: (r: Response) => void;
    fetchMock.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const pending = api('/me');
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    auth.currentUser = {
      uid: 'synthetic-owner-b',
      getIdToken: async () => 'different-synthetic-token',
    };
    finish(
      new Response(JSON.stringify({ error: { message: 'Expired old session' } }), { status: 401 }),
    );
    await expect(pending).rejects.toThrow('session changed');
    expect(signOut).not.toHaveBeenCalled();
  });
  it('discards old private data after logout and does not send requests after token acquisition changes owner', async () => {
    fetchMock.mockImplementation(async () => {
      auth.currentUser = null;
      return new Response(JSON.stringify({ data: { privateGoal: 'Only owner a' } }));
    });
    await expect(api('/roadmaps')).rejects.toThrow('session changed');
    fetchMock.mockClear();
    auth.currentUser = {
      uid: 'synthetic-owner-a',
      getIdToken: async () => {
        auth.currentUser = null;
        return 'synthetic-token';
      },
    };
    await expect(api('/me')).rejects.toThrow('session changed');
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('signs out only a matching current browser session and keeps generic error fallback', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ error: { message: 'Sign in again' } }), { status: 401 }),
    );
    await expect(api('/me')).rejects.toThrow('Sign in again');
    expect(signOut).toHaveBeenCalledWith(auth);
    fetchMock.mockResolvedValue(new Response('{}', { status: 500 }));
    await expect(api('/me')).rejects.toThrow('could not be completed');
  });
});

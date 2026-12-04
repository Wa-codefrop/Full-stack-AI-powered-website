import { getApps, initializeApp } from 'firebase/app';
import {
  browserSessionPersistence,
  connectAuthEmulator,
  getAuth,
  setPersistence,
} from 'firebase/auth';

const local =
  import.meta.env.VITE_USE_EMULATORS === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS !== 'false');
if (local && !['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)) {
  throw new Error('Local authentication requires a loopback origin.');
}
const config = local
  ? {
      apiKey: 'demo-key',
      projectId: 'demo-competencyprep',
      authDomain: 'demo-competencyprep.firebaseapp.com',
    }
  : {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    };
if (
  !config.apiKey ||
  !config.projectId ||
  !config.authDomain ||
  (!local && config.projectId.startsWith('demo-'))
) {
  throw new Error('Public Firebase configuration is required for this environment.');
}
const app = getApps()[0] ?? initializeApp(config);
export const auth = getAuth(app);
if (local) {
  const port = Number(import.meta.env.VITE_AUTH_EMULATOR_PORT ?? 9099);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error('Invalid local Auth emulator port.');
  connectAuthEmulator(auth, `http://127.0.0.1:${port}`, { disableWarnings: true });
}
export const authReady = setPersistence(auth, browserSessionPersistence);
export const isLocalWorkspace = local;

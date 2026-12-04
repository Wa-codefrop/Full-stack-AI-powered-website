export const authEmulatorUrl = `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099'}`;
export function emulatorAddress(host: string | undefined) {
  if (!host) throw new Error('Run through the local emulator test command.');
  const url = new URL(`http://${host}`);
  if (!['127.0.0.1', 'localhost'].includes(url.hostname))
    throw new Error('QA requires loopback emulators.');
  return { host: url.hostname, port: Number(url.port) };
}

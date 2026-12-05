import process from 'node:process';
import console from 'node:console';
import { Buffer } from 'node:buffer';
import { createServer } from 'node:net';
import { get } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webPort = 5173;
const webUrl = `http://127.0.0.1:${webPort}`;
function available(port) {
  return new Promise((resolvePort, reject) => {
    const server = createServer();
    server.once('error', (error) => {
      if (error.code === 'EADDRINUSE') resolvePort(false);
      else reject(new Error(`Cannot check local port ${port}.`));
    });
    server.listen(port, '127.0.0.1', () => server.close(() => resolvePort(true)));
  });
}
function matches(url, check) {
  return new Promise((resolveMatch) => {
    const request = get(url, { timeout: 1500, agent: false }, (response) => {
      if (response.statusCode !== 200) {
        response.resume();
        resolveMatch(false);
        return;
      }
      let text = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => {
        text += chunk;
        if (Buffer.byteLength(text, 'utf8') > 8192) {
          response.destroy();
          resolveMatch(false);
        }
      });
      response.once('error', () => resolveMatch(false));
      response.once('end', () => {
        try {
          resolveMatch(check(text));
        } catch {
          resolveMatch(false);
        }
      });
    });
    request.once('timeout', () => request.destroy());
    request.once('error', () => resolveMatch(false));
  });
}
async function main() {
  // Read only the API port. Do not load backend credentials into the web process.
  const envPath = resolve(root, '.env');
  const portText =
    process.env.PORT ??
    (existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')).PORT : undefined) ??
    '3001';
  const apiPort = Number(portText);
  if (!Number.isInteger(apiPort) || apiPort < 1 || apiPort > 65535 || apiPort === webPort)
    throw new Error('PORT must be an integer from 1 to 65535, different from web port 5173.');
  const [webFree, apiFree] = await Promise.all([available(webPort), available(apiPort)]);
  if (!webFree || !apiFree) {
    const [webMatches, apiMatches] = await Promise.all([
      webFree
        ? false
        : matches(webUrl, (text) => text.includes('<title>CompetencyPrep AI</title>')),
      apiFree
        ? false
        : matches(
            `http://127.0.0.1:${apiPort}/api/v1/health`,
            (text) => JSON.parse(text).data?.service === 'competencyprep-api',
          ),
    ]);
    if (webMatches && apiMatches) {
      console.log(`CompetencyPrep is already running at ${webUrl}`);
      console.log(
        `Web ${webPort} and API ${apiPort} are already responding. Startup skipped; no contracts rebuilt or existing processes stopped.`,
      );
      console.log(
        'To apply startup configuration changes, stop the original dev command before starting it again.',
      );
      return;
    }
    const ports = [!webFree ? webPort : null, !apiFree ? apiPort : null].filter((p) => p !== null);
    throw new Error(
      `Cannot start development: port(s) ${ports.join(', ')} are already in use. Keep the existing server, or stop it in its original terminal before starting another copy.`,
    );
  }
  const npm = process.env.npm_execpath;
  if (!npm) throw new Error('Start development with npm run dev from the repository root.');
  const build = spawnSync(
    process.execPath,
    [npm, 'run', 'build', '-w', '@competencyprep/contracts'],
    { cwd: root, stdio: 'inherit' },
  );
  if (build.error || build.status !== 0) {
    process.exitCode = build.status ?? 1;
    return;
  }
  const require = createRequire(import.meta.url);
  const manifest = require.resolve('concurrently/package.json');
  const bin = resolve(
    dirname(manifest),
    JSON.parse(readFileSync(manifest, 'utf8')).bin.concurrently,
  );
  const child = spawn(process.execPath, [bin, '-k', 'npm:dev:api', 'npm:dev:web'], {
    cwd: root,
    stdio: 'inherit',
  });
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
  child.once('error', () => {
    console.error('Could not launch development services.');
    process.exitCode = 1;
  });
  child.once('exit', (code, signal) => {
    process.exitCode = code ?? (signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : 1);
  });
}
try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

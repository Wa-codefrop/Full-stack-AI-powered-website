import { createServer } from 'node:http';

if (process.env.APP_ENV !== 'test') throw new Error('Synthetic AI fixture runs only in tests.');
const server = createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  if (req.url === '/health') {
    res.end('{"status":"synthetic"}');
    return;
  }
  if (req.url !== '/v1/chat/completions' || req.method !== 'POST') {
    res.writeHead(404).end('{}');
    return;
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    size += Buffer.byteLength(chunk);
    if (size > 4096) {
      res.writeHead(413).end('{}');
      return;
    }
    chunks.push(Buffer.from(chunk));
  }
  const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
    messages?: { content?: string }[];
    max_tokens?: number;
  };
  if (
    req.headers.authorization !== 'Bearer synthetic-browser-provider-credential' ||
    body.messages?.[0]?.content !== 'Reply with the single word OK. This is a connection test.' ||
    body.max_tokens !== 512
  ) {
    res.writeHead(401).end('{"error":"synthetic rejected credential"}');
    return;
  }
  res.end(
    JSON.stringify({
      choices: [{ message: { content: 'OK' } }],
      usage: { prompt_tokens: 15, completion_tokens: 1 },
    }),
  );
});
server.listen(8181, '127.0.0.1');
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => server.close(() => process.exit(0)));

import { createServer } from 'node:http';
import { lessonReply } from './mentor.js';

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
    if (size > 32768) {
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
    ![512, 2048].includes(body.max_tokens ?? 0)
  ) {
    res.writeHead(401).end('{"error":"synthetic rejected credential"}');
    return;
  }
  const prompt = body.messages?.[0]?.content ?? '';
  let text = 'OK';
  if (prompt.startsWith('mentor-v1\n')) {
    if (body.max_tokens !== 2048) {
      res.writeHead(400).end('{}');
      return;
    }
    const data = JSON.parse(
      prompt.split('\nDATA_JSON\n')[1]?.split('\nEND_DATA_JSON')[0] ?? '{}',
    ) as { officialCurriculum?: { topic?: { id: string } }; request?: { message?: string } };
    if (data.request?.message === 'simulate-provider-outage') {
      res.writeHead(503).end('{}');
      return;
    }
    const reply = lessonReply(
      prompt.includes('Checkpoint formative feedback')
        ? 6
        : Number(/Stage (\d)/.exec(prompt)?.[1] ?? 1),
    );
    reply.citations = [`curriculum:${data.officialCurriculum?.topic?.id}`];
    text = JSON.stringify(reply);
  } else if (prompt.startsWith('ROADMAP_PRIORITIES_V1\n')) {
    const content = prompt.split('\nDATA_JSON\n')[1]?.split('\nEND_DATA_JSON')[0];
    const data = JSON.parse(content ?? '{}') as { courses?: { id: string }[] };
    if (!data.courses?.length) {
      res.writeHead(400).end('{}');
      return;
    }
    text = JSON.stringify({
      courseOrder: data.courses.slice(0, 2).map((c) => c.id),
      explanation:
        'Begin with the suggested foundations; prerequisites and availability remain enforced by the calendar engine.',
    });
  } else if (prompt !== 'Reply with the single word OK. This is a connection test.') {
    res.writeHead(400).end('{}');
    return;
  }
  res.end(
    JSON.stringify({
      choices: [{ message: { content: text } }],
      usage: { prompt_tokens: 15, completion_tokens: 1 },
    }),
  );
});
server.listen(8181, '127.0.0.1');
for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => server.close(() => process.exit(0)));

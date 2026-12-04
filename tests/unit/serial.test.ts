import { expect, it } from 'vitest';
import { serialByKey } from '../../apps/api/src/serial.js';

it('serializes one key while allowing another owner to proceed', async () => {
  const run = serialByKey();
  const events: string[] = [];
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const first = run('owner-a', async () => {
    events.push('a-first');
    await gate;
    events.push('a-finished');
  });
  const second = run('owner-a', async () => {
    events.push('a-second');
    return 2;
  });
  await run('owner-b', async () => {
    events.push('b');
  });
  expect(events).toEqual(['a-first', 'b']);
  release();
  expect(await second).toBe(2);
  await first;
  expect(events).toEqual(['a-first', 'b', 'a-finished', 'a-second']);
});

it('releases failed work and supports later requests on the same key', async () => {
  const run = serialByKey();
  const failure = run('owner-a', async () => {
    throw new Error('synthetic failure');
  });
  const following = run('owner-a', async () => 3);
  await expect(failure).rejects.toThrow('synthetic failure');
  expect(await following).toBe(3);
  expect(await run('owner-a', async () => 4)).toBe(4);
});

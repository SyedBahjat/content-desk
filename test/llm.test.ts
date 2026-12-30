import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { z } from 'zod';
import { askJson } from '../lib/llm';

const Schema = z.object({ post: z.string() });
const reply = (content: string) => Response.json({ choices: [{ message: { content } }] });
const ask = () => askJson(Schema, 'system', 'prompt', 60_000);
const fetchMock = vi.fn<typeof fetch>();
const modelsTried = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)).model);

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.stubEnv('FREE_AI_API_KEY', 'test');
  vi.stubEnv('MODEL', 'auto/coding:free');
  vi.spyOn(console, 'info').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => { fetchMock.mockReset(); vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test('uses the first model when it works, even inside a code fence', async () => {
  fetchMock.mockResolvedValueOnce(reply('Here you go:\n```json\n{"post":"hi"}\n```'));
  expect(await ask()).toEqual({ post: 'hi' });
  expect(modelsTried()).toHaveLength(1);
});
test('moves on after an error, a timeout and output in the wrong shape', async () => {
  fetchMock
    .mockResolvedValueOnce(new Response('busy', { status: 503 }))
    .mockRejectedValueOnce(new DOMException('slow', 'TimeoutError'))
    .mockResolvedValueOnce(reply('{"wrong":1}'))
    .mockResolvedValueOnce(reply('{"post":"fourth"}'));
  expect(await ask()).toEqual({ post: 'fourth' });
  expect(modelsTried().at(-1)).toBe('auto/coding:free');
});
test('uses a second service when one is configured', async () => {
  vi.stubEnv('FALLBACK_BASE_URL', 'https://other.example/v1');
  vi.stubEnv('FALLBACK_API_KEY', 'second');
  vi.stubEnv('FALLBACK_MODEL', 'their-model');
  fetchMock.mockImplementation(async (url) => (String(url).startsWith('https://other.example') ? reply('{"post":"rescued"}') : new Response('down', { status: 500 })));
  expect(await ask()).toEqual({ post: 'rescued' });
});
test('gives a readable error when everything fails or no key is set', async () => {
  fetchMock.mockImplementation(async () => new Response('down', { status: 500 }));
  await expect(ask()).rejects.toThrow('busy right now');
  vi.stubEnv('FREE_AI_API_KEY', '');
  await expect(ask()).rejects.toThrow('not connected');
});

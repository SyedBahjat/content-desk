import { z } from 'zod';
import { UserError } from './errors';

const WINDOW_MS = 10 * 60_000;
const MAX_REQUESTS = 50; // one full run is 5 requests, plus the image
// ponytail: counts live in one server instance, so this slows abuse but cannot
// stop it. The hard stop is the spending cap on the API key; use Redis for real traffic.
const hits = new Map<string, number[]>();

export function checkRate(request: Request) {
  const ip = request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local';
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_REQUESTS) throw new UserError('That is a lot of requests. Wait ten minutes and try again.', 429);
  if (hits.size > 5_000) hits.clear();
  hits.set(ip, [...recent, now]);
}

/** POST handler with rate limiting, input validation and readable errors. */
export const handler =
  <T extends z.ZodType>(schema: T, run: (input: z.infer<T>) => Promise<unknown>) =>
  async (request: Request) => {
    try {
      checkRate(request);
      const input = schema.safeParse(await request.json().catch(() => null));
      if (!input.success) throw new UserError(input.error.issues[0]?.message ?? 'That request was not valid.');
      return Response.json(await run(input.data));
    } catch (error) {
      if (error instanceof UserError) return Response.json({ error: error.message }, { status: error.status });
      console.error(error);
      return Response.json({ error: 'Something went wrong on our side. Try again.' }, { status: 500 });
    }
  };

export const sourceText = z
  .string()
  .trim()
  .min(300, 'Paste at least a few paragraphs, 300 characters or more.')
  .max(60_000, 'That is over 60,000 characters. Paste one article or section at a time.');

import { z } from 'zod';
import { UserError } from './errors';

// Free models come and go, so every request walks this list until one returns
// valid output. Order and settings come from timing each model on a real
// article (December 2026): thinking is kept low because it ate most of the wait.
type Model = { url: string; key: string; id: string; timeoutMs: number; options: Record<string, unknown> };

const JSON_MODE = { response_format: { type: 'json_object' } };
const NO_THINKING = { reasoning: { enabled: false } };
const MAX_TOKENS = 8_000;

function models(): Model[] {
  const { BASE_URL, FREE_AI_API_KEY, MODEL, FALLBACK_BASE_URL, FALLBACK_API_KEY, FALLBACK_MODEL } = process.env;
  const main = { url: BASE_URL || 'https://www.freeai.com/api/v1', key: FREE_AI_API_KEY ?? '' };
  const list: Model[] = [
    { ...main, id: 'cheaperinference/beam-contributor', timeoutMs: 45_000, options: { ...JSON_MODE, reasoning_effort: 'low' } },
    { ...main, id: 'cheaperinference/nemotron-3.5-lightning-free', timeoutMs: 40_000, options: { ...JSON_MODE, ...NO_THINKING } },
    { ...main, id: 'cheaperinference/glyph-cluster', timeoutMs: 50_000, options: NO_THINKING }, // rejects JSON mode
    { ...main, id: MODEL || 'auto/chat:free', timeoutMs: 50_000, options: NO_THINKING },
    // Optional second service, in case the first is down altogether.
    { url: FALLBACK_BASE_URL ?? '', key: FALLBACK_API_KEY ?? '', id: FALLBACK_MODEL ?? '', timeoutMs: 50_000, options: {} },
  ];
  return list.filter((m) => m.url && m.key && m.id);
}

/** The first complete JSON object in a reply, which may be wrapped in prose or a code fence. */
function parseJson(reply: string): unknown {
  return JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
}

async function tryModel<T extends z.ZodType>(model: Model, schema: T, system: string, user: string, timeoutMs: number): Promise<z.infer<T>> {
  const res = await fetch(`${model.url.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    signal: AbortSignal.timeout(timeoutMs),
    headers: { authorization: `Bearer ${model.key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: model.id,
      max_tokens: MAX_TOKENS,
      ...model.options,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const body = await res.json();
  return schema.parse(parseJson(body.choices?.[0]?.message?.content ?? ''));
}

export async function askJson<T extends z.ZodType>(schema: T, system: string, prompt: string, budgetMs: number): Promise<z.infer<T>> {
  const available = models();
  if (!available.length) throw new UserError('The AI service is not connected. The site owner needs to add an API key.', 503);
  const user = `${prompt}\n\nReply with one JSON object and nothing else. It must match this JSON Schema:\n${JSON.stringify(z.toJSONSchema(schema))}`;
  const deadline = Date.now() + budgetMs;
  for (const model of available) {
    const left = deadline - Date.now();
    if (left <= 0) break;
    const started = Date.now();
    try {
      const result = await tryModel(model, schema, system, user, Math.min(model.timeoutMs, left));
      console.info(`AI: ${model.id} answered in ${Date.now() - started} ms`);
      return result;
    } catch (error) {
      console.warn(`AI: ${model.id} failed after ${Date.now() - started} ms:`, String(error).slice(0, 300));
    }
  }
  throw new UserError('All the free AI models are busy right now. Wait a minute and try again.', 503);
}

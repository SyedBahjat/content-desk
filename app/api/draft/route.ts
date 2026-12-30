import { z } from 'zod';
import { makeDraft } from '@/lib/ai';
import { CHANNEL_IDS } from '@/lib/channels';
import { handler, sourceText } from '@/lib/route';

export const maxDuration = 300;
const MAX_FIELDS = 20;

const DraftInput = z.object({
  channel: z.enum(CHANNEL_IDS),
  source: sourceText,
  facts: z.array(z.string().max(600)).max(20),
  own: z.array(z.string().trim().min(1).max(300)).max(10, 'Add up to 10 points of your own.').default([]),
  audience: z.string().max(300),
  angle: z.string().max(600),
  link: z.url({ protocol: /^https?$/, error: 'That link is not a valid web address.' }).max(2_000).optional(),
  isArticleLink: z.boolean().optional(),
  instruction: z.string().max(500, 'Keep the request under 500 characters.').optional(),
  current: z.record(z.string().max(40), z.string().max(6_000)).refine((o) => Object.keys(o).length <= MAX_FIELDS, 'Too many fields.').optional(),
}).refine((r) => r.facts.length + r.own.length > 0, 'Keep at least one point selected.');

export const POST = handler(DraftInput, makeDraft);

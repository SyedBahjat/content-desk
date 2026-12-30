import { z } from 'zod';
import { makeBrief } from '@/lib/ai';
import { handler, sourceText } from '@/lib/route';

export const maxDuration = 300;
export const POST = handler(z.object({ source: sourceText }), ({ source }) => makeBrief(source));

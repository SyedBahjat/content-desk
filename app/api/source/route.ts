import { z } from 'zod';
import { fetchArticle } from '@/lib/extract';
import { handler } from '@/lib/route';

export const POST = handler(z.object({ url: z.string().min(1, 'Enter a link.').max(2_000) }), ({ url }) => fetchArticle(url));

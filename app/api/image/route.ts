import { UserError } from '@/lib/errors';
import { fetchImage } from '@/lib/extract';
import { checkRate } from '@/lib/route';

const ONE_DAY = 86_400;

export async function GET(request: Request) {
  try {
    checkRate(request);
    const params = new URL(request.url).searchParams;
    const { bytes, type, extension } = await fetchImage(params.get('url') ?? '');
    const disposition = params.has('download') ? `attachment; filename="article-image.${extension}"` : 'inline';
    return new Response(bytes, {
      headers: { 'content-type': type, 'content-disposition': disposition, 'cache-control': `public, max-age=${ONE_DAY}, s-maxage=${ONE_DAY}` },
    });
  } catch (error) {
    if (error instanceof UserError) return Response.json({ error: error.message }, { status: error.status });
    console.error(error);
    return Response.json({ error: 'That image could not be loaded.' }, { status: 500 });
  }
}

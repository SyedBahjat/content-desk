import * as cheerio from 'cheerio';
import { UserError } from './errors';

// Only AutoScale's public sites. This is also the SSRF guard: the server never
// fetches a host a visitor chose. Anything else can be pasted as text.
const SITES = ['autoscale.ventures', 'vinaudit.com', 'vinaudit.ca', 'squidproxies.com', 'elitework.com', 'instant-ip.net', 'locowork.org'];
const MAX_BYTES = 3_000_000;
const MAX_IMAGE_BYTES = 4_000_000; // Vercel caps a response at 4.5 MB
const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const MAX_REDIRECTS = 4;
const TIMEOUT_MS = 12_000;
const MIN_ARTICLE_CHARS = 300;
const RELATED = /^(related|recommended|more|popular) (articles|posts|reading|resources|guides|use cases)$|^(keep reading|read next|you (may|might) also like)\b/i;
const FURNITURE = 'script,style,noscript,svg,iframe,form,nav,header nav,footer,aside,[role=navigation],[aria-hidden=true],.sidebar,.related,.comments,.breadcrumb';

export function checkUrl(input: string): URL {
  const raw = input.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
  } catch {
    throw new UserError('That does not look like a web address. Check it, or paste the article text.');
  }
  if (url.protocol === 'http:') url.protocol = 'https:';
  const isOurs = SITES.some((site) => url.hostname === site || url.hostname.endsWith(`.${site}`));
  if (url.protocol !== 'https:' || url.port || url.username || url.password || !isOurs) {
    throw new UserError('Links work for AutoScale brand sites only (VinAudit, SquidProxies, EliteWork and others). For any other page, paste the text.');
  }
  return url;
}

export function articleFromHtml(html: string): { title: string; text: string; image?: string } {
  const $ = cheerio.load(html);
  const title = ($('h1').first().text() || $('meta[property="og:title"]').attr('content') || $('title').text()).replace(/\s+/g, ' ').trim();
  const image = $('meta[property="og:image"]').attr('content');
  $(FURNITURE).remove();
  $('li').filter((_, el) => $(el).children('a[href^="#"]').text().trim() === $(el).text().trim()).remove(); // table of contents
  const blocksIn = (root: ReturnType<typeof $>) => {
    const blocks = root
      .find('h2,h3,h4,p,li,blockquote,td,th')
      .filter((_, el) => $(el).find('p,li,h2,h3,h4,td').length === 0)
      .map((_, el) => $(el).text().replace(/\s+/g, ' ').trim())
      .get()
      .filter(Boolean);
    const end = blocks.findIndex((b) => RELATED.test(b));
    return end > 0 ? blocks.slice(0, end) : blocks;
  };
  // Card grids also use <article>, so take whichever container holds the most text.
  const candidates = $('article,main,[role=main],.entry-content,.post-content').toArray().map((el) => blocksIn($(el)).join('\n\n'));
  const best = candidates.sort((a, b) => b.length - a.length)[0] ?? '';
  return { title, image, text: best.length >= MIN_ARTICLE_CHARS ? best : blocksIn($('body')).join('\n\n') };
}

/** The page's main image as a full address, if it is hosted on one of our sites. */
export function brandImage(image: string | undefined, page: string): string | undefined {
  if (!image) return undefined;
  try {
    return checkUrl(new URL(image, page).href).href;
  } catch {
    return undefined; // an article without a usable image is still a good article
  }
}

/** Fetch from an allowed site, sending every redirect back through checkUrl. */
async function fetchAllowed(input: string, accept: string): Promise<{ res: Response; url: URL }> {
  let url = checkUrl(input);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': 'Mozilla/5.0 (compatible; ContentDesk/0.1)', accept },
    }).catch((cause) => {
      throw new UserError('That page did not respond. Try again, or paste the article text.', 502, { cause });
    });
    const next = res.headers.get('location');
    if (res.status < 300 || res.status >= 400 || !next) return { res, url };
    url = checkUrl(new URL(next, url).href);
  }
  throw new UserError('That link redirects too many times. Paste the article text instead.', 502);
}

export async function fetchArticle(input: string) {
  const { res, url } = await fetchAllowed(input, 'text/html');
  if (!res.ok) throw new UserError(`That page returned an error (${res.status}). Check the link, or paste the article text.`, 502);
  if (!res.headers.get('content-type')?.includes('html')) throw new UserError('That link is not a web page. Paste the text instead.');
  const html = await res.text();
  if (html.length > MAX_BYTES) throw new UserError('That page is too large to read. Paste the article text instead.');
  const article = articleFromHtml(html);
  if (article.text.length < MIN_ARTICLE_CHARS) throw new UserError('There was too little text on that page. Paste the article text instead.');
  return { ...article, image: brandImage(article.image, url.href), url: url.href };
}

export async function fetchImage(input: string) {
  const { res } = await fetchAllowed(input, 'image/*');
  const type = res.headers.get('content-type')?.split(';')[0].trim() ?? '';
  const extension = IMAGE_TYPES[type]; // SVG is left out because it can carry scripts
  if (!res.ok || !extension) throw new UserError('That image could not be loaded.', 502);
  const bytes = await res.arrayBuffer();
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new UserError('That image is too large.', 502);
  return { bytes, type, extension };
}

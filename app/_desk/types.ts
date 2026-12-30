import type { Brief, Draft } from '@/lib/ai';
import type { ChannelId } from '@/lib/channels';

export type Source = { title: string; text: string; url?: string; image?: string };
export type DeskDraft = Draft & { previous?: Draft };
/** `link` is what the marketer typed in the link box; undefined means the article's own link. */
export type DeskBrief = Brief & { link?: string };
export type Drafts = Partial<Record<ChannelId, DeskDraft>>;
export type Saved = { source: Source; brief: DeskBrief | null; skipped: string[]; drafts: Drafts };

const STORE = 'content-desk';

/** Saved work, or null when there is none or it is not in the shape this version writes. */
export function loadWork(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Saved | null;
    const isUsable =
      typeof saved?.source?.text === 'string' && typeof saved.source.title === 'string' && Array.isArray(saved.skipped) &&
      (saved.brief === null || Array.isArray(saved.brief?.facts)) &&
      Object.values(saved.drafts).every((d) => d && typeof d.values === 'object' && Array.isArray(d.support));
    return isUsable ? saved : null;
  } catch {
    return null;
  }
}

export function saveWork(work: Saved | null) {
  try {
    if (work) localStorage.setItem(STORE, JSON.stringify(work));
    else localStorage.removeItem(STORE);
  } catch {
    // Storage is blocked or full. The page still works; it just won't survive a reload.
  }
}

/** The headline counts as part of the article when claims are checked. */
export const fullText = ({ title, text }: Source) => (text.startsWith(title) ? text : `${title}\n\n${text}`);

/** A full web address, '' when the box is empty, or null when it is not a usable link. */
export function cleanLink(input: string): string | null {
  const text = input.trim();
  if (!text) return '';
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('No connection. Check your internet and try again.');
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? 'That took too long or failed. Try again.');
  return data as T;
}

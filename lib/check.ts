// The fact check is plain code, not another model call: the model proposes a
// source quote for each claim, and these functions decide whether it is real.
export type Support = { phrase: string; quote: string };
export type Range = [start: number, end: number];
export type Review = { linked: Support[]; yours: Support[]; broken: Support[]; numbers: string[]; unlinked: string[] };

const MIN_SENTENCE_WORDS = 4;
const MAX_UNBACKED_SHARE = 0.4;
const POINTER = /^(?:👉\s*)?(read|more|see|get|explore|learn|full)\b[^.!?]{0,60}https?:\/\/\S+$/i; // "Read the full guide: https://…"

// "Most teams assume…" is a claim about people. A quote about the topic does not prove it.
const CROWD = /\b(most|many) (?:\w+ )?(people|teams|companies|businesses|marketers|developers|users)\b[^.!?]{0,20}\b(think|assume|believe|expect|don['’]t realize)\b/i;

/** Find `needle` word for word, ignoring case, whitespace and typographic quotes or dashes. */
export function locate(haystack: string, needle: string): Range | null {
  const words = needle.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const pattern = words
    .map((w) =>
      w
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replace(/['‘’]/g, "['‘’]")
        .replace(/["“”]/g, '["“”]')
        .replace(/[-–—]/g, '[-–—]'),
    )
    .join('\\s+');
  const match = new RegExp(pattern, 'i').exec(haystack);
  return match && [match.index, match.index + match[0].length];
}

/** Find a quote. The AI may join real sentences from different places, so each one can also match alone. */
export function findQuote(source: string, quote: string): Range | null {
  const whole = locate(source, quote);
  if (whole) return whole;
  const found = quote.split(/(?<=[.!?])\s+/).map((sentence) => locate(source, sentence));
  return found.every((range) => range !== null) ? found[0] : null;
}

/** The AI sometimes cites an approved point instead of the article. Swap in the passage that point was verified with. */
export const resolveQuotes = (support: Support[], facts: { claim: string; quote: string }[], source: string): Support[] =>
  support.map((s) => {
    if (findQuote(source, s.quote)) return s;
    const point = facts.find((f) => f.quote && locate(f.claim, s.quote.trim().replace(/[.]$/, '')));
    return point ? { ...s, quote: point.quote } : s;
  });

const SCALE: Record<string, number> = {
  k: 1e3, thousand: 1e3, m: 1e6, mn: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, trillion: 1e12,
};
const WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100,
};
const UNIT = '%|per\\s?cent\\b|thousand\\b|million\\b|billion\\b|trillion\\b|times\\b|bn\\b|mn\\b|[kmbx]\\b';
const NUMBER = new RegExp(`(?<![\\w.])\\$?(\\d[\\d,]*(?:\\.\\d+)?|\\.\\d+)(?:\\s?(${UNIT}))?`, 'gi');
const SPELLED = new RegExp(`\\b(${Object.keys(WORDS).join('|')})(?=\\s(?:${UNIT}))`, 'gi');
const LIST_MARKER = /^\s*\d+(?:[.)]\s|\uFE0F?\u20E3)/gm;

function numbersIn(text: string) {
  const clean = text
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(LIST_MARKER, '')
    .replace(SPELLED, (word) => String(WORDS[word.toLowerCase()]));
  return [...clean.matchAll(NUMBER)].map(([raw, digits, unit = '']) => {
    const u = unit.toLowerCase();
    const value = Number(digits.replace(/,/g, '')) * (SCALE[u] ?? 1);
    const kind = u === '%' || u.startsWith('per') ? '%' : u === 'x' || u === 'times' ? 'x' : '';
    return { raw: raw.trim().replace(/,$/, ''), id: `${Number(value.toPrecision(12))}${kind}` };
  });
}

/** Numbers in the draft that never appear in the source, as written in the draft. */
export function unsupportedNumbers(draft: string, source: string): string[] {
  // "one" is skipped: it is usually a pronoun, and would let "#1" through.
  const spelled = Object.entries(WORDS).flatMap(([w, n]) => (n > 1 && new RegExp(`\\b${w}\\b`, 'i').test(source) ? [String(n)] : []));
  const known = new Set([...numbersIn(source).map((n) => n.id), ...spelled]);
  return [...new Set(numbersIn(draft).filter((n) => !known.has(n.id)).map((n) => n.raw))];
}

const sentences = (text: string) =>
  text.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.split(/\s+/).length >= MIN_SENTENCE_WORDS);

const wordCount = (text: string) => text.split(/\s+/).filter((w) => /\w/.test(w)).length;

/** True when linked phrases account for most of the sentence, not just a few words of it. */
function isCovered(sentence: string, linked: Support[]): boolean {
  if (linked.some((s) => locate(s.phrase, sentence))) return true;
  const rest = linked.reduce((text, s) => {
    const found = locate(text, s.phrase);
    return found ? `${text.slice(0, found[0])} ${text.slice(found[1])}` : text;
  }, sentence);
  return wordCount(rest) / wordCount(sentence) <= MAX_UNBACKED_SHARE;
}

/** `own` holds points the marketer added: allowed, but never shown as backed by the article. */
export function reviewDraft(draft: string, support: Support[], source: string, own: string[] = []): Review {
  const isUnprovenCrowd = (text: string) => { const said = CROWD.exec(text); return said !== null && !locate(source, said[0]); };
  const present = support.filter((s) => locate(draft, s.phrase) && !isUnprovenCrowd(s.phrase)); // edits can remove a claim
  const linked = present.filter((s) => findQuote(source, s.quote));
  const rest = present.filter((s) => !findQuote(source, s.quote));
  const isYours = (s: Support) => own.some((point) => locate(point, s.quote));
  const yours = rest.filter(isYours);
  return {
    linked,
    yours,
    broken: rest.filter((s) => !isYours(s)),
    numbers: unsupportedNumbers(draft, [source, ...own].join('\n')),
    unlinked: sentences(draft).filter((s) => !s.endsWith('?') && !s.startsWith('#') && !POINTER.test(s) && (isUnprovenCrowd(s) || !isCovered(s, [...linked, ...yours]))),
  };
}

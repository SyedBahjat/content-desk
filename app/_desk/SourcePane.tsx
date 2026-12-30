import { useEffect, useMemo, useRef } from 'react';
import type { Fact } from '@/lib/ai';
import { findQuote, type Range } from '@/lib/check';
import type { Source } from './types';

type Piece = { text: string; kind: 'plain' | 'fact' | 'active' };

/** Split the article around the quoted passages. The active quote wins any overlap. */
function split(text: string, facts: Fact[], quote: string | null): Piece[] {
  const active = quote ? findQuote(text, quote) : null;
  const ranges = facts
    .map((f) => findQuote(text, f.quote))
    .filter((r): r is Range => r !== null && !(active && r[0] < active[1] && active[0] < r[1]))
    .map((range) => ({ range, kind: 'fact' as Piece['kind'] }));
  const ordered = [...ranges, ...(active ? [{ range: active, kind: 'active' as const }] : [])].sort((a, b) => a.range[0] - b.range[0]);
  const pieces: Piece[] = [];
  let at = 0;
  for (const { range: [start, end], kind } of ordered) {
    if (start < at) continue;
    pieces.push({ text: text.slice(at, start), kind: 'plain' }, { text: text.slice(start, end), kind });
    at = end;
  }
  return [...pieces, { text: text.slice(at), kind: 'plain' }];
}

export function SourcePane({ source, facts, quote }: { source: Source; facts: Fact[]; quote: { text: string } | null }) {
  const active = useRef<HTMLElement>(null);
  const pieces = useMemo(() => split(source.text, facts, quote?.text ?? null), [source.text, facts, quote]);

  const isInTitle = quote !== null && !findQuote(source.text, quote.text);

  useEffect(() => {
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (quote) active.current?.scrollIntoView({ block: 'center', behavior: isCalm ? 'auto' : 'smooth' });
  }, [quote]);

  return (
    <article className="galley" tabIndex={0} aria-label="Article text">
      <h1>{isInTitle ? <mark ref={active}>{source.title}</mark> : source.title}</h1>
      {source.url && <a href={source.url} target="_blank" rel="noreferrer">{new URL(source.url).hostname}</a>}
      <div className="galley-text">
        {pieces.map((p, i) =>
          p.kind === 'plain' ? p.text
          : p.kind === 'active' ? <mark key={`${i}-${p.text}`} ref={active}>{p.text}</mark>
          : <span key={i} className="fact-line">{p.text}</span>,
        )}
      </div>
      <p className="unseen" role="status">{quote && `Highlighted in the article: ${quote.text}`}</p>
    </article>
  );
}

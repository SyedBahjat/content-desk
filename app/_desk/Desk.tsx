'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Brief, Draft } from '@/lib/ai';
import { locate, resolveQuotes } from '@/lib/check';
import { CHANNEL_IDS, type ChannelId } from '@/lib/channels';
import { BriefPanel } from './BriefPanel';
import { ChannelCard } from './ChannelCard';
import { SourcePane } from './SourcePane';
import { StartForm } from './StartForm';
import { Welcome } from './Welcome';
import { cleanLink, fullText, loadWork, post, saveWork, type DeskBrief, type Drafts, type Source } from './types';

export function Desk() {
  const [source, setSource] = useState<Source | null>(null);
  const [brief, setBrief] = useState<DeskBrief | null>(null);
  const [skipped, setSkipped] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<Drafts>({});
  const [busy, setBusy] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<{ text: string } | null>(null); // a new object each click, so the same quote can be shown twice
  const show = (text: string) => setQuote({ text });
  const [isRestored, setIsRestored] = useState(false);
  const asked = useRef<Partial<Record<ChannelId, string>>>({}); // so "Try again" repeats the same request
  const run = useRef(0); // ignore replies that arrive after "Start over"

  useEffect(() => {
    const saved = loadWork();
    if (saved) {
      setSource(saved.source);
      setBrief(saved.brief);
      setSkipped(saved.skipped);
      setDrafts(saved.drafts);
    }
    setIsRestored(true);
  }, []);

  useEffect(() => {
    if (isRestored) saveWork(source && { source, brief, skipped, drafts });
  }, [isRestored, source, brief, skipped, drafts]);

  async function task<T>(name: string, work: () => Promise<T>, done: (result: T) => void) {
    const current = run.current;
    setBusy((b) => [...b, name]);
    setErrors(({ [name]: _, ...rest }) => rest);
    try {
      const result = await work();
      if (current === run.current) done(result);
    } catch (error) {
      if (current === run.current) setErrors((e) => ({ ...e, [name]: (error as Error).message }));
    } finally {
      if (current === run.current) setBusy((b) => b.filter((x) => x !== name));
    }
  }

  const kept = brief?.facts.filter((f) => !skipped.includes(f.claim)) ?? [];
  const own = kept.filter((f) => f.isOwn).map((f) => f.claim);
  const link = brief?.link === undefined ? source?.url : cleanLink(brief.link);

  const readBrief = (text: string) => task('brief', () => post<Brief>('/api/brief', { source: text }), setBrief);

  function open(next: Source) {
    setSource(next);
    void readBrief(fullText(next));
  }

  const openLink = (url: string) => task('source', () => post<Source>('/api/source', { url }), open);

  function draft(channel: ChannelId, instruction?: string) {
    if (!source || !brief) return;
    asked.current = { ...asked.current, [channel]: instruction };
    const facts = kept.filter((f) => !f.isOwn).map((f) => f.claim);
    const existing = drafts[channel];
    const body = {
      channel, facts, own, instruction,
      source: fullText(source), audience: brief.audience, angle: brief.angle, link: link || undefined, isArticleLink: link === source.url,
      current: instruction ? existing?.values : undefined,
    };
    void task(channel, () => post<Draft>('/api/draft', body), (result) =>
      setDrafts((d) => ({ ...d, [channel]: { ...result, support: resolveQuotes(result.support, brief.facts, fullText(source)), previous: existing && { values: existing.values, support: existing.support } } })),
    );
  }

  function addPoint(text: string) {
    if (!source || !brief || brief.facts.some((f) => f.claim === text)) return;
    // Words taken straight from the article count as an article point, with a source to show.
    const point = locate(fullText(source), text) ? { claim: text, quote: text } : { claim: text, quote: '', isOwn: true };
    setBrief({ ...brief, facts: [...brief.facts, point] });
  }

  function startOver() {
    run.current++;
    setSource(null);
    setBrief(null);
    setSkipped([]);
    setDrafts({});
    setBusy([]);
    setErrors({});
    setQuote(null);
  }

  const hasDrafts = CHANNEL_IDS.some((id) => drafts[id] || busy.includes(id) || errors[id]);

  return (
    <div className="desk">
      <aside className="pane" aria-label="Source article">
        <header className="masthead">
          <p className="wordmark">Content Desk</p>
          {source ? <button className="ghost" onClick={startOver}>Start over</button> : <nav aria-label="About this project"><Link className="ghost" href="/brief">Product brief</Link><Link className="ghost" href="/build-log">Build log</Link></nav>}
        </header>
        {source ? (
          <SourcePane source={source} facts={brief?.facts.filter((f) => !f.isOwn) ?? []} quote={quote} />
        ) : (
          <StartForm isBusy={busy.includes('source')} error={errors.source} onLink={openLink} onText={open} />
        )}
      </aside>

      <main className="work">
        {!source && <Welcome isBusy={busy.includes('source')} onPick={openLink} />}
        {source && (
          <BriefPanel
            brief={brief}
            isBusy={busy.includes('brief')}
            isWriting={CHANNEL_IDS.some((id) => busy.includes(id))}
            error={errors.brief}
            skipped={skipped}
            hasDrafts={hasDrafts}
            onRetry={() => readBrief(fullText(source))}
            onChange={(change) => setBrief((b) => b && { ...b, ...change })}
            onToggle={(claim) => setSkipped((s) => (s.includes(claim) ? s.filter((c) => c !== claim) : [...s, claim]))}
            onAdd={addPoint}
            onRemove={(claim) => setBrief((b) => b && { ...b, facts: b.facts.filter((f) => f.claim !== claim) })}
            link={brief?.link ?? source.url ?? ''}
            onShow={show}
            onWrite={() => CHANNEL_IDS.forEach((id) => draft(id))}
          />
        )}
        {source && hasDrafts &&
          CHANNEL_IDS.map((id) => (
            <ChannelCard
              key={id}
              id={id}
              draft={drafts[id]}
              source={fullText(source)}
              own={own}
              link={link || undefined}
              image={source.image}
              isBusy={busy.includes(id)}
              error={errors[id]}
              onShow={show}
              onEdit={(key, text) =>
                setDrafts((d) => {
                  const now = d[id];
                  return now ? { ...d, [id]: { ...now, values: { ...now.values, [key]: text } } } : d;
                })
              }
              onUndo={() => setDrafts((d) => ({ ...d, [id]: d[id]?.previous }))}
              onRewrite={(instruction) => draft(id, instruction)}
              onRetry={() => draft(id, asked.current[id])}
            />
          ))}
        <footer className="colophon">
          A trial project prototype by Syed, built from public pages only. Not an official AutoScale product. Your work is saved in this browser. <Link href="/brief">Product brief</Link> · <Link href="/build-log">AI build log</Link>
        </footer>
      </main>
    </div>
  );
}

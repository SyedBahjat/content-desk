import { useState } from 'react';
import { cleanLink, type DeskBrief } from './types';
import { Working } from './Working';

const MAX_POINT = 300;
const MAX_OWN = 10;

type Props = {
  brief: DeskBrief | null;
  link: string;
  isBusy: boolean;
  isWriting: boolean;
  error?: string;
  skipped: string[];
  hasDrafts: boolean;
  onRetry: () => void;
  onChange: (change: Partial<Pick<DeskBrief, 'audience' | 'angle' | 'link'>>) => void;
  onToggle: (claim: string) => void;
  onAdd: (point: string) => void;
  onRemove: (claim: string) => void;
  onShow: (quote: string) => void;
  onWrite: () => void;
};

export function BriefPanel(p: Props) {
  const [point, setPoint] = useState('');
  const isBadLink = cleanLink(p.link) === null;
  const isFull = (p.brief?.facts.filter((f) => f.isOwn).length ?? 0) >= MAX_OWN;
  const kept = p.brief?.facts.filter((f) => !p.skipped.includes(f.claim)).length ?? 0;
  return (
    <section aria-labelledby="brief" aria-busy={p.isBusy}>
      <h2 id="brief">What the article says</h2>
      {p.isBusy && <Working lines={6}>Reading the whole article and finding the points worth sharing. Usually 10 to 20 seconds.</Working>}
      {p.error && <p className="error" role="alert">{p.error} <button className="link" onClick={p.onRetry}>Try again</button></p>}
      {!p.brief && !p.isBusy && !p.error && <button className="primary" onClick={p.onRetry}>Find the key points</button>}
      {p.brief && (
        <>
          <p className="lede">The strongest points from the whole article, each backed by a passage in it. Untick any you don’t want, or add your own.</p>
          <ul className="facts">
            {p.brief.facts.map((f) => (
              <li key={f.claim}>
                <label>
                  <input type="checkbox" checked={!p.skipped.includes(f.claim)} onChange={() => p.onToggle(f.claim)} />
                  <span>{f.claim}{f.isOwn && <small>Added by you, not in the article</small>}</span>
                </label>
                {f.isOwn ? (
                  <button className="link" onClick={() => p.onRemove(f.claim)} aria-label={`Remove: ${f.claim}`}>Remove</button>
                ) : (
                  <button className="link" onClick={() => p.onShow(f.quote)} aria-label={`Show the source for: ${f.claim}`}>Source</button>
                )}
              </li>
            ))}
          </ul>
          <form
            className="revise"
            onSubmit={(e) => {
              e.preventDefault();
              if (!point.trim()) return;
              p.onAdd(point.trim());
              setPoint('');
            }}
          >
            <label htmlFor="add-point">Add a point</label>
            <input
              id="add-point" value={point} maxLength={MAX_POINT} disabled={isFull}
              placeholder={isFull ? 'That is the most you can add' : 'Something the list missed, or an offer to mention'}
              onChange={(e) => setPoint(e.target.value)}
            />
            <button className="secondary" disabled={isFull}>Add</button>
          </form>
          {p.brief.dropped > 0 && (
            <p className="note">{p.brief.dropped} more {p.brief.dropped === 1 ? 'point was' : 'points were'} removed because the quote was not in the article.</p>
          )}
          <div className="aim">
            <label>Audience<input value={p.brief.audience} maxLength={300} onChange={(e) => p.onChange({ audience: e.target.value })} /></label>
            <label>Angle<textarea value={p.brief.angle} maxLength={600} rows={2} onChange={(e) => p.onChange({ angle: e.target.value })} /></label>
            <label>
              Link to include
              <input
                type="text" inputMode="url" autoComplete="off" maxLength={2_000} value={p.link} aria-invalid={isBadLink}
                placeholder="Leave empty for no link"
                onChange={(e) => p.onChange({ link: e.target.value })}
              />
            </label>
          </div>
          <button className="primary" disabled={!kept || isBadLink || p.isWriting} onClick={p.onWrite}>
            {p.isWriting ? 'Writing…' : p.hasDrafts ? 'Rewrite all channels' : 'Write all three channels'}
          </button>
          {isBadLink && <p className="error" role="alert">That link is not a full web address. Fix it, or leave the box empty.</p>}
          {!kept && <p className="note">Keep at least one point to continue.</p>}
        </>
      )}
    </section>
  );
}

import { useMemo, useRef, useState } from 'react';
import { CHANNELS, countChars, overLimit, type ChannelId, type Field } from '@/lib/channels';
import { reviewDraft } from '@/lib/check';
import { ArticleImage } from './ArticleImage';
import { CheckPanel } from './CheckPanel';
import type { DeskDraft } from './types';

/** Opens the site's own post box with the text filled in. The marketer still presses Post. */
const COMPOSE: Partial<Record<ChannelId, { site: string; url: string }>> = {
  linkedin: { site: 'LinkedIn', url: 'https://www.linkedin.com/feed/?shareActive=true&text=' },
  x: { site: 'X', url: 'https://x.com/intent/post?text=' },
};

const SHORTER = { label: 'Shorter', ask: 'Make it about a third shorter. Keep the strongest point and any link.' };
const QUICK: Record<ChannelId, { label: string; ask: string }[]> = {
  linkedin: [
    SHORTER,
    { label: 'Longer', ask: 'Make it about a third longer, going past the usual length if needed. Explain the main point more fully using the approved points, without filler.' },
    { label: 'Add more detail', ask: 'Work in one or two more specific details from the approved points that are not in it yet.' },
  ],
  x: [SHORTER],
  newsletter: [
    SHORTER,
    { label: 'Longer', ask: 'Make the body about a third longer, going past the usual length if needed. Explain the main point more fully using the approved points, without filler.' },
    { label: 'Add more detail', ask: 'Work one or two more specific details from the approved points into the body.' },
  ],
  ads: [SHORTER],
};

type Props = {
  id: ChannelId;
  draft?: DeskDraft;
  source: string;
  own: string[];
  link?: string;
  image?: string;
  isBusy: boolean;
  error?: string;
  onShow: (quote: string) => void;
  onEdit: (key: string, text: string) => void;
  onUndo: () => void;
  onRewrite: (instruction?: string) => void;
  onRetry: () => void;
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState('Copy');
  async function copy() {
    setState(await navigator.clipboard.writeText(text).then(() => 'Copied', () => 'Copy failed'));
    setTimeout(() => setState('Copy'), 1_600);
  }
  return <button className="link" onClick={copy} aria-label={`${state}: ${label}`} aria-live="polite">{state}</button>;
}

export function ChannelCard({ id, draft, source, own, link, image, isBusy, error, onShow, onEdit, onUndo, onRewrite, onRetry }: Props) {
  const { name, fields } = CHANNELS[id];
  const [instruction, setInstruction] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const values = draft?.values;
  const compose = COMPOSE[id];
  const ownText = own.join('\n'); // a stable value, so the check reruns only when a point changes
  const review = useMemo(
    () => values && reviewDraft(fields.map((f) => values[f.key]).join('\n'), draft.support, source, ownText.split('\n').filter(Boolean)),
    [values, draft?.support, fields, source, ownText],
  );
  const everything = values && fields.map((f) => (fields.length > 1 ? `${f.group ? `${f.group}, ` : ''}${f.label}: ${values[f.key]}` : values[f.key])).join('\n\n');

  function renderField(f: Field, i: number) {
    if (!values) return null;
    const text = values[f.key] ?? '';
    const length = countChars(text, id);
    const isLong = length > f.max;
    const inputId = `${id}-${f.key}`;
    const shared = {
      id: inputId, value: text, 'aria-invalid': isLong, 'aria-describedby': `${inputId}-count`,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onEdit(f.key, e.target.value),
    };
    return (
      <div key={f.key}>
        {f.group && f.group !== fields[i - 1]?.group && <h3>{f.group}</h3>}
        <div className="field">
          <div className="field-head">
            <label htmlFor={inputId}>{f.label}</label>
            <span id={`${inputId}-count`} className={isLong ? 'count over' : 'count'}>
              {length.toLocaleString('en')} of {f.max.toLocaleString('en')}{isLong && `, ${length - f.max} too long`}
            </span>
            <CopyButton text={text} label={f.label} />
          </div>
          {f.multiline ? <textarea rows={f.max > 500 ? 12 : f.max > 200 ? 5 : 2} {...shared} /> : <input {...shared} />}
        </div>
      </div>
    );
  }

  return (
    <section className="card" aria-labelledby={`${id}-title`} aria-busy={isBusy}>
      <header>
        <h2 id={`${id}-title`} ref={heading} tabIndex={-1}>{name}</h2>
        {draft?.previous && !isBusy && <button className="link" onClick={() => { heading.current?.focus(); onUndo(); }}>Undo rewrite</button>}
        {everything && fields.length > 1 && <CopyButton text={everything} label={`all ${name} copy`} />}
      </header>
      {!values && !isBusy && !error && <button className="secondary" onClick={onRetry}>Write the {name}</button>}
      {isBusy && <p className="working" role="status">{draft ? 'Rewriting' : 'Writing'} and checking the {name}…</p>}
      {error && <p className="error" role="alert">{error} <button className="link" onClick={() => onRetry()}>Try again</button></p>}
      {values && review && (
        <div className={isBusy ? 'card-body waiting' : 'card-body'} inert={isBusy}>
          {image && id !== 'ads' && <ArticleImage key={image} url={image} />}
          <div>{fields.map(renderField)}</div>
          {compose && (
            <p className="compose">
              <a className="secondary" href={compose.url + encodeURIComponent(values.post)} target="_blank" rel="noreferrer" onClick={() => void navigator.clipboard?.writeText(values.post).catch(() => {})}>
                Open in {compose.site}
              </a>
              <span>The text is copied too, in case the box opens empty.{image && ' Add the image there.'}</span>
            </p>
          )}
          <CheckPanel review={review} long={overLimit(id, values)} hasLink={!link || id === 'ads' || Object.values(values).some((v) => v.includes(link))} onShow={onShow} />
          <div className="quick" role="group" aria-label={`Quick changes to the ${name}`}>
            {QUICK[id].map((q) => (
              <button key={q.label} className="secondary" onClick={() => { heading.current?.focus(); onRewrite(q.ask); }}>{q.label}</button>
            ))}
          </div>
          <form
            className="revise"
            onSubmit={(e) => {
              e.preventDefault();
              const request = instruction.trim() || undefined;
              heading.current?.focus(); // the form is disabled while it rewrites
              onRewrite(request);
              setInstruction('');
            }}
          >
            <label htmlFor={`${id}-revise`}>Ask for a change</label>
            <input
              id={`${id}-revise`} value={instruction} maxLength={500}
              placeholder="Make it shorter and lead with pricing"
              onChange={(e) => setInstruction(e.target.value)}
            />
            <button className="secondary">{instruction.trim() ? 'Revise' : 'Write a new version'}</button>
          </form>
        </div>
      )}
    </section>
  );
}

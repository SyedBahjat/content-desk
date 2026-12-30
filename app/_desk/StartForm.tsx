import { useState } from 'react';
import { readImage } from './readImage';
import type { Source } from './types';

type Props = { isBusy: boolean; error?: string; onLink: (url: string) => void; onText: (source: Source) => void };
type Mode = 'link' | 'write';

const MODES: { id: Mode; label: string }[] = [
  { id: 'link', label: 'Use a link' },
  { id: 'write', label: 'Write your own' },
];
const MIN_CHARS = 300;
const MAX_CHARS = 60_000;
const MAX_TITLE = 120;

export function StartForm({ isBusy, error, onLink, onText }: Props) {
  const [mode, setMode] = useState<Mode>('link');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [image, setImage] = useState<string>();
  const [problem, setProblem] = useState('');

  async function chooseImage(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setProblem('');
    try {
      setImage(await readImage(file));
    } catch (cause) {
      setProblem((cause as Error).message);
    }
    input.value = ''; // so the same file can be chosen again after removing it
  }

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (mode === 'link') return onLink(url);
    const clean = text.trim();
    if (clean.length < MIN_CHARS) return setProblem(`Write a little more. The tool needs at least ${MIN_CHARS} characters, and you have ${clean.length}.`);
    if (clean.length > MAX_CHARS) return setProblem('That is over 60,000 characters. Use one article or section at a time.');
    onText({ title: title.trim() || clean.split('\n')[0].slice(0, MAX_TITLE), text: clean, image });
  }

  const message = (mode === 'write' && problem) || error;
  return (
    <div className="start">
      <h1>One article in. LinkedIn, email and ads out.</h1>
      <form onSubmit={submit}>
        <div className="modes" role="group" aria-label="How to add your content">
          {MODES.map((m) => (
            <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.label}</button>
          ))}
        </div>
        {mode === 'link' ? (
          <label>
            Link to a post, product page or case study
            <input
              type="text" inputMode="url" autoComplete="off" required value={url}
              placeholder="https://www.squidproxies.com/blog/…"
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
        ) : (
          <>
            <label>
              Title (optional)
              <input type="text" autoComplete="off" maxLength={MAX_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label>
              Write or paste your text
              <small>Don’t include anything confidential. The free AI models may keep or learn from what they receive.</small>
              <textarea required rows={6} value={text} onChange={(e) => { setText(e.target.value); setProblem(''); }} />
            </label>
            <div className="picker">
              {image && <img src={image} alt="Your chosen image" />}
              <label className="file">
                {image ? 'Change image' : 'Add an image (optional)'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={chooseImage} />
              </label>
              {image && <button type="button" className="ghost" onClick={() => setImage(undefined)}>Remove</button>}
            </div>
          </>
        )}
        {message && <p className="error" role="alert">{message}</p>}
        <div className="row">
          <button className="primary" disabled={isBusy} aria-busy={isBusy}>{isBusy ? 'Reading the page…' : mode === 'link' ? 'Read this article' : 'Use this text'}</button>
        </div>
      </form>
    </div>
  );
}

import { VOICES } from '@/lib/voice';
import { Working } from './Working';

const SAMPLES = [
  { kind: 'Blog post', site: 'SquidProxies', title: 'How AI Agents Will Change Web Scraping Infrastructure', url: 'https://www.squidproxies.com/blog/ai-agents-web-scraping-infrastructure' },
  { kind: 'Blog post', site: 'SquidProxies', title: 'Ethical Data Collection Practices for Businesses', url: 'https://www.squidproxies.com/blog/ethical-data-collection-practices-businesses' },
  { kind: 'Product page', site: 'SquidProxies', title: 'Rotating Residential Proxies', url: 'https://www.squidproxies.com/residential-proxies' },
];

export function Welcome({ isBusy, onPick }: { isBusy: boolean; onPick: (url: string) => void }) {
  return (
    <>
      <section aria-labelledby="samples">
        <h2 id="samples">Try it with a real article</h2>
        {isBusy && <Working>Opening the article…</Working>}
        <ul className="samples">
          {SAMPLES.map((s) => (
            <li key={s.url}>
              <button disabled={isBusy} onClick={() => onPick(s.url)}>
                <span>{s.title}</span>
                <small>{s.site}, {s.kind.toLowerCase()}</small>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="voice">
        <h2 id="voice">The voices it writes in</h2>
        <p className="lede">Each brand sounds different, so each has its own rules, taken from lines it has already published.</p>
        {VOICES.map((voice) => (
          <details key={voice.brand} open={voice.brand === 'SquidProxies'}>
            <summary><h3>{voice.brand}</h3> {voice.summary}</summary>
            <dl className="voice">
              {voice.rules.map((v) => (
                <div key={v.rule}>
                  <dt>{v.rule}</dt>
                  <dd>“{v.evidence}” <cite>{v.from}</cite></dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </section>
    </>
  );
}

import { VOICE } from '@/lib/voice';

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
        <h2 id="voice">The voice it writes in</h2>
        <p className="lede">Four rules, each taken from a line AutoScale has already published.</p>
        <dl className="voice">
          {VOICE.map((v) => (
            <div key={v.rule}>
              <dt>{v.rule}</dt>
              <dd>“{v.evidence}” <cite>{v.from}</cite></dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}

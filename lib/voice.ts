// Drawn only from public copy: the websites, and the posts visible without
// logging in on the brands' LinkedIn pages, read December 2026. Each rule
// carries the line it came from, so the marketing team can challenge it.
export type Voice = { brand: string; when: string; summary: string; rules: { rule: string; evidence: string; from: string }[] };

export const VOICES: Voice[] = [
  {
    brand: 'AutoScale',
    when: 'the article is about AutoScale, VinAudit, EliteWork or any brand other than SquidProxies',
    summary: 'Warm and people-first.',
    rules: [
      {
        rule: 'Open with a direct question the right reader would say yes to.',
        evidence: 'Do you have an eye for detail and a curiosity for figuring out why things don’t add up?',
        from: 'AutoScale on LinkedIn',
      },
      {
        rule: 'Speak as “we”, warmly, and keep the people doing the work in view.',
        evidence: 'it’s the people behind the work who make the journey worthwhile',
        from: 'AutoScale on LinkedIn',
      },
      {
        rule: 'Say plainly what the thing does, with specifics rather than hype.',
        evidence: 'Building automated, scalable systems for web business operations',
        from: 'autoscale.ventures',
      },
      {
        rule: 'Invite, don’t push. The call to action offers a next step, never false urgency.',
        evidence: 'we’d love to hear from you!',
        from: 'AutoScale on LinkedIn',
      },
    ],
  },
  {
    brand: 'SquidProxies',
    when: 'the article is about SquidProxies, proxies or web scraping',
    summary: 'A practical expert who clears up confusion.',
    rules: [
      {
        rule: 'Open with an assumption the article corrects, then say what really happens.',
        evidence: 'Most people think proxies alone are enough for online anonymity.',
        from: 'SquidProxies on LinkedIn',
      },
      {
        rule: 'Teach something usable: short, practical steps instead of a sales pitch.',
        evidence: 'Here are 5 practical tips for more secure proxy browsing:',
        from: 'SquidProxies on LinkedIn',
      },
      {
        rule: 'Boil it down to one simple rule the reader can remember.',
        evidence: 'One identity = one browser profile = one proxy.',
        from: 'SquidProxies on LinkedIn',
      },
      {
        rule: 'Be fair about when each option fits, even when it is not ours.',
        evidence: 'Different tools for different jobs.',
        from: 'SquidProxies on LinkedIn',
      },
    ],
  },
];

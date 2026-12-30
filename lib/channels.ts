export type ChannelId = 'linkedin' | 'x' | 'newsletter' | 'ads';
export type Field = { key: string; label: string; max: number; group?: string; multiline?: boolean };
export type Channel = { name: string; brief: string; fields: Field[] };

const adPair = (letter: 'A' | 'B'): Field[] => [
  { key: `li_intro_${letter.toLowerCase()}`, label: `Intro text ${letter}`, max: 150, group: 'LinkedIn sponsored', multiline: true },
  { key: `li_headline_${letter.toLowerCase()}`, label: `Headline ${letter}`, max: 70, group: 'LinkedIn sponsored' },
];

export const CHANNELS: Record<ChannelId, Channel> = {
  linkedin: {
    name: 'LinkedIn post',
    brief: `One organic company-page post, 600 to 1,100 characters. Make one argument, not a summary: choose the 2 or 3 approved points that serve it and leave out the rest. LinkedIn hides everything after about 200 characters, so open with a situation the reader recognises from their own work, or the mistake this article helps them avoid. Then say what to do instead and why. Paragraphs of one or two short sentences with a blank line between them. Near the end, point to the article. Finish with a question a practitioner would actually want to answer, then two or three hashtags on the last line.`,
    fields: [{ key: 'post', label: 'Post', max: 3000, multiline: true }],
  },
  x: {
    name: 'X post',
    brief: `One post for X. The whole post, link included, must fit in 280 characters, and a link always counts as 23, so keep your own words under 230. Make one sharp point from the approved list, in one to three short sentences. Open with the point itself, not a build-up to it. No hashtags, no thread, and no "read more to find out" teasing.`,
    fields: [{ key: 'post', label: 'Post', max: 280, multiline: true }],
  },
  newsletter: {
    name: 'Email newsletter',
    brief: `One newsletter item written to one person, using "you". Choose the 2 or 3 most useful approved points and leave out the rest. The subject says what the reader gets, and the preview adds to it instead of repeating it. Body of 110 to 170 words in three or four short paragraphs with a blank line between them: the problem in the reader's own day, what helps and why, then a sentence leading to the button. The call to action is button text, two to five words.`,
    fields: [
      { key: 'subject', label: 'Subject line', max: 50 },
      { key: 'preview', label: 'Preview text', max: 90 },
      { key: 'body', label: 'Body', max: 1800, multiline: true },
      { key: 'cta', label: 'Button', max: 30 },
    ],
  },
  ads: {
    name: 'Ads',
    brief: `Paid ads for people who have never heard of the product. Lead with what the reader can do or avoid, in words they would use themselves. No field names, code or unexplained abbreviations. Google combines the search headlines in any order, so each must make sense alone and no two may say the same thing; include the name of the brand the article is about (such as SquidProxies, never AutoScale Ventures) in exactly one, as part of a useful headline. Descriptions are complete sentences. LinkedIn variants A and B must test two different angles, such as a problem to avoid and a result to gain. Never put a link in ad text. Character limits are absolute and include spaces, so aim a few characters under.`,
    fields: [
      ...[1, 2, 3, 4, 5].map((n): Field => ({ key: `g_headline_${n}`, label: `Headline ${n}`, max: 30, group: 'Google Search' })),
      ...[1, 2].map((n): Field => ({ key: `g_description_${n}`, label: `Description ${n}`, max: 90, group: 'Google Search' })),
      ...adPair('A'),
      ...adPair('B'),
    ],
  },
};

export const CHANNEL_IDS = Object.keys(CHANNELS) as ChannelId[];

const X_LINK = 23; // X shortens every link to this length
const X_SINGLE = /^[\u0000-\u10FF\u2000-\u200D\u2010-\u201F\u2032-\u2037]$/; // everything else counts as two

function xLength(text: string): number {
  const words = text.replace(/https?:\/\/\S+/g, 'x'.repeat(X_LINK));
  return [...new Intl.Segmenter().segment(words)].reduce(
    (sum, { segment }) => sum + (/\p{Extended_Pictographic}/u.test(segment) ? 2 : [...segment].reduce((n, c) => n + (X_SINGLE.test(c) ? 1 : 2), 0)), 0,
  );
}

export const countChars = (text: string, channel?: ChannelId) => (channel === 'x' ? xLength(text) : [...text].length);

export const overLimit = (channel: ChannelId, values: Record<string, string>) =>
  CHANNELS[channel].fields
    .map(({ key, label, max }) => ({ key, label, length: countChars(values[key] ?? '', channel), max }))
    .filter((f) => f.length > f.max);

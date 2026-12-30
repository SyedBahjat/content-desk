export type ChannelId = 'linkedin' | 'newsletter' | 'ads';
export type Field = { key: string; label: string; max: number; group?: string; multiline?: boolean };
export type Channel = { name: string; brief: string; fields: Field[] };

const adPair = (letter: 'A' | 'B'): Field[] => [
  { key: `li_intro_${letter.toLowerCase()}`, label: `Intro text ${letter}`, max: 150, group: 'LinkedIn sponsored', multiline: true },
  { key: `li_headline_${letter.toLowerCase()}`, label: `Headline ${letter}`, max: 70, group: 'LinkedIn sponsored' },
];

export const CHANNELS: Record<ChannelId, Channel> = {
  linkedin: {
    name: 'LinkedIn post',
    brief: `One organic company-page post, 600 to 1,100 characters. Make one argument, not a summary: choose the approved points that serve it and leave out the rest. LinkedIn hides everything after about 200 characters, so the opening must follow the first rule of the brand voice and make sense alone. Then say what to do instead and why. Paragraphs of one or two short sentences with a blank line between them. For SquidProxies, put the practical part in one list of 3 to 5 short lines, each starting with "✔ ", each a different approved point, and all in the same form, such as all actions to take. No line may repeat the opening. Then give the takeaway on its own line, as one memorable rule that adds something new. For other brands, write it in paragraphs without a list. Near the end, give the link on one line like this: 👉 Read the full guide: [link]. For a product page, use: 👉 See how it works: [link]. If there is no link, leave that line out. Finish with a question a practitioner would actually want to answer, then three to five hashtags on the last line.`,
    fields: [{ key: 'post', label: 'Post', max: 3000, multiline: true }],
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

export const countChars = (text: string) => [...text].length;

export const overLimit = (channel: ChannelId, values: Record<string, string>) =>
  CHANNELS[channel].fields
    .map(({ key, label, max }) => ({ key, label, length: countChars(values[key] ?? ''), max }))
    .filter((f) => f.length > f.max);

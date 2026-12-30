import { expect, test } from 'vitest';
import { CHANNELS, countChars, overLimit } from '../lib/channels';

test('Google ad fields carry the platform limits', () => {
  const google = CHANNELS.ads.fields.filter((f) => f.group === 'Google Search');
  expect(google.filter((f) => f.max === 30)).toHaveLength(5);
  expect(google.filter((f) => f.max === 90)).toHaveLength(2);
});
test('overLimit reports only the fields that are too long', () => {
  const fields = { subject: 'x'.repeat(51), preview: 'ok', body: 'ok', cta: 'Read it' };
  expect(overLimit('newsletter', fields)).toEqual([{ key: 'subject', label: 'Subject line', length: 51, max: 50 }]);
});
test('an emoji counts as one character', () => expect(countChars('a🚀')).toBe(2));

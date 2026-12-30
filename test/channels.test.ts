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
test('X counts any link as 23 characters and an emoji as 2', () => {
  expect(countChars('See https://www.squidproxies.com/blog/a-very-long-address-indeed-for-a-post', 'x')).toBe(27);
  expect(countChars('a🚀', 'x')).toBe(3);
  expect(countChars('It’s “fine”', 'x')).toBe(11);
  expect(overLimit('x', { post: 'x'.repeat(281) })).toEqual([{ key: 'post', label: 'Post', length: 281, max: 280 }]);
});

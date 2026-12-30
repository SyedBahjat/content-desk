import { describe, expect, test } from 'vitest';
import { findQuote, locate, resolveQuotes, reviewDraft, unsupportedNumbers } from '../lib/check';

const SOURCE = `VinAudit’s Market Values API returns a statistical estimate — along with the evidence behind it.
It has sold 20M+ reports and holds 40 billion records. A single report costs $9.99.
Accuracy rose 12% across three regions in 2,500 tests.`;

describe('locate', () => {
  test('finds a quote despite different quotes, dashes, case and line breaks', () => {
    const range = locate(SOURCE, "vinaudit's market values API returns a statistical estimate - along with");
    expect(range && SOURCE.slice(...range)).toMatch(/^VinAudit’s .* along with$/);
    expect(locate(SOURCE, 'evidence behind it. It has sold')).not.toBeNull();
  });
  test('returns null for a paraphrase or an empty quote', () => {
    expect(locate(SOURCE, 'the API gives you a statistical guess')).toBeNull();
    expect(locate(SOURCE, '   ')).toBeNull();
  });
  test('treats regex characters as plain text', () => {
    expect(locate('Costs $9.99 (one report).', '$9.99 (one report)')).not.toBeNull();
    expect(locate('Costs $9x99', '$9.99')).toBeNull();
  });
});

describe('unsupportedNumbers', () => {
  test('accepts the same number written another way', () => {
    expect(unsupportedNumbers('20 million reports, 40B+ records, $9.99, 2500 tests, 12 percent, 3 regions', SOURCE)).toEqual([]);
  });
  test('flags invented or altered numbers', () => {
    expect(unsupportedNumbers('Save 90% with 25M reports', SOURCE)).toEqual(['90%', '25M']);
  });
  test('does not treat a percentage and a plain number as the same', () => {
    expect(unsupportedNumbers('12 regions', SOURCE)).toEqual(['12']);
  });
  test('ignores digits inside words and links', () => {
    expect(unsupportedNumbers('B2B teams: https://example.com/2031/99', SOURCE)).toEqual([]);
  });
});

describe('reviewDraft', () => {
  const support = [
    { phrase: 'holds 40 billion records', quote: 'holds 40 billion records' },
    { phrase: 'trusted by every dealer', quote: 'every dealer in America trusts it' },
    { phrase: 'text the marketer deleted', quote: 'A single report costs $9.99' },
  ];
  const review = reviewDraft('It holds 40 billion records. It is trusted by every dealer. Want a closer look?', support, SOURCE);

  test('links a phrase only when its quote is really in the source', () => {
    expect(review.linked.map((s) => s.phrase)).toEqual(['holds 40 billion records']);
    expect(review.broken.map((s) => s.phrase)).toEqual(['trusted by every dealer']);
  });
  test('lists statements with no source, but not questions', () => {
    expect(review.unlinked).toEqual(['It is trusted by every dealer.']);
  });
});

describe('reviewer findings', () => {
  const source = 'No one else does this. We hold 40 records in 5 regions. Fees fell 12%. Sales hit 40 billion.';
  test('catches invented numbers in other notations', () => {
    expect(unsupportedNumbers('40 trillion records, 5x faster, .5% fee, #1 provider', source)).toEqual(['40 trillion', '5x', '.5%', '1']);
    expect(unsupportedNumbers('ten million dealers, fifty percent cheaper', source)).toEqual(['10 million', '50 percent']);
  });
  test('accepts equivalent notations and numbered lists', () => {
    expect(unsupportedNumbers('1. Fees fell 12 per cent\n2) Sales hit 40bn', source)).toEqual([]);
  });
  test('a short linked phrase does not vouch for the rest of a sentence', () => {
    const support = [{ phrase: 'We hold 40 records', quote: 'We hold 40 records' }];
    const sentence = 'We hold 40 records and every dealer in America loves us.';
    expect(reviewDraft(sentence, support, source).unlinked).toEqual([sentence]);
    expect(reviewDraft('We hold 40 records today.', support, source).unlinked).toEqual([]);
  });
});

test('a plain pointer to the article does not need a source, but a claim with a link does', () => {
  const draft = 'Read the full guide: https://vinaudit.com/blog/x\n👉 Read the full guide: https://vinaudit.com/blog/x\nWe are the market leader worldwide https://vinaudit.com';
  expect(reviewDraft(draft, [], 'source').unlinked).toEqual(['We are the market leader worldwide https://vinaudit.com']);
});

describe('findQuote', () => {
  const article = 'Agents can make mistakes. They may misread a page. Some stop early.\n\nEvery output should pass validation.';
  test('accepts real sentences joined from different places, pointing at the first', () => {
    const range = findQuote(article, 'They may misread a page. Every output should pass validation.');
    expect(range && article.slice(...range)).toBe('They may misread a page.');
  });
  test('rejects the quote if any sentence in it is not in the article', () => {
    expect(findQuote(article, 'They may misread a page. Agents never fail.')).toBeNull();
    expect(findQuote(article, '')).toBeNull();
  });
});

describe('points the marketer added', () => {
  const own = ['New customers get 20% off until Friday'];
  const support = [{ phrase: 'New customers get 20% off until Friday', quote: own[0] }];
  const draft = 'New customers get 20% off until Friday.';
  test('are accepted, but listed apart from what the article backs', () => {
    expect(reviewDraft(draft, support, 'The article.', own)).toEqual({ linked: [], yours: support, broken: [], numbers: [], unlinked: [] });
  });
  test('are still flagged when the marketer did not add them', () => {
    const review = reviewDraft(draft, support, 'The article.');
    expect(review.broken).toEqual(support);
    expect(review.numbers).toEqual(['20%']);
  });
});

test('keycap list numbers such as 1️⃣ are list markers, not claims', () => {
  expect(unsupportedNumbers('1️⃣ Disable WebRTC\n2️⃣ Clear cookies, saving 9 hours', 'No digits here.')).toEqual(['9']);
});

test('a claim about what most people think needs the article to say so, even with a real quote', () => {
  const claim = 'Most teams assume agents replace scrapers.';
  const support = [{ phrase: claim, quote: 'Agents will not replace scrapers.' }];
  expect(reviewDraft(claim, support, 'Agents will not replace scrapers.')).toMatchObject({ linked: [], unlinked: [claim] });
  expect(reviewDraft(claim, [{ phrase: claim, quote: claim }], claim)).toMatchObject({ linked: [{ phrase: claim }], unlinked: [] });
});

test('a citation of an approved point becomes the article passage that proved it, and nothing else changes', () => {
  const source = 'Collection should stop when the purpose is unclear.';
  const facts = [{ claim: 'Pause if the purpose is unclear', quote: source }, { claim: 'We won an award', quote: '', isOwn: true }];
  const cite = (quote: string) => resolveQuotes([{ phrase: 'p', quote }], facts, source)[0].quote;
  expect(cite('Pause if the purpose is unclear')).toBe(source);
  expect(cite('We won an award')).toBe('We won an award');
  expect(cite('Something invented')).toBe('Something invented');
});

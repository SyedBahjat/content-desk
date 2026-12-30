import { describe, expect, test } from 'vitest';
import { articleFromHtml, brandImage, checkUrl } from '../lib/extract';

describe('checkUrl', () => {
  test('accepts AutoScale brand sites and their subdomains over https', () => {
    expect(checkUrl('https://data.vinaudit.com/blog/x').hostname).toBe('data.vinaudit.com');
    expect(checkUrl('squidproxies.com/blog').protocol).toBe('https:');
  });
  test.each(['http://169.254.169.254/latest', 'https://evilvinaudit.com', 'https://vinaudit.com.evil.io', 'file:///etc/passwd', 'https://vinaudit.com:8080/', 'https://a:b@vinaudit.com/', 'nonsense here'])(
    'rejects %s', (url) => expect(() => checkUrl(url)).toThrow(),
  );
});

test('articleFromHtml keeps the article and drops page furniture', () => {
  const para = 'A real paragraph with enough words to count as article text. '.repeat(6);
  const { title, text } = articleFromHtml(`<title>Site | X</title><nav>Menu</nav><main><h1>The title</h1>
    <article class="card">Related</article><h2>Part one</h2><p>${para}</p><ul><li>First</li><li>Second</li></ul>
    <script>alert(1)</script></main><footer>Copyright</footer>`);
  expect(title).toBe('The title');
  expect(text).toContain('Part one\n\nA real paragraph');
  expect(text).toContain('First\n\nSecond');
  expect(text).not.toMatch(/Menu|Copyright|alert/);
});

test('articleFromHtml drops contents lists and everything from "Related Articles" on', () => {
  const para = 'A real paragraph with enough words to count as article text. '.repeat(6);
  const { text } = articleFromHtml(`<main><h1>T</h1><ul><li><a href="#one">Jump to one</a></li></ul><p>${para}</p>
    <p>Related costs are covered <a href="#x">below</a>.</p><h2>One</h2><p>${para}</p><h2>Related Articles</h2><p>Another post teaser</p></main>`);
  expect(text).not.toMatch(/Jump to one|Another post teaser|Related Articles/);
  expect(text).toContain('Related costs are covered below.');
});

describe('article image', () => {
  const page = 'https://www.squidproxies.com/blog/x';
  test('uses the main image the page declares, not other images on it', () => {
    const { image } = articleFromHtml('<meta property="og:image" content="https://cdn.squidproxies.com/a.jpg"><main><img src="/related.jpg"></main>');
    expect(brandImage(image, page)).toBe('https://cdn.squidproxies.com/a.jpg');
  });
  test('resolves relative links and skips missing or outside images', () => {
    expect(brandImage('/assets/b.png', page)).toBe('https://www.squidproxies.com/assets/b.png');
    expect(brandImage(undefined, page)).toBeUndefined();
    expect(brandImage('https://evil.example/c.jpg', page)).toBeUndefined();
  });
});

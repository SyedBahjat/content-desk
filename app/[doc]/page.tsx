import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { marked } from 'marked';
import type { Metadata } from 'next';
import Link from 'next/link';

const DOCS: Record<string, string> = { brief: 'Product brief', 'build-log': 'AI build log' };
type Props = { params: Promise<{ doc: string }> };

export const dynamicParams = false; // only the pages below exist, each built once from docs/
export const generateStaticParams = () => Object.keys(DOCS).map((doc) => ({ doc }));
export const generateMetadata = async ({ params }: Props): Promise<Metadata> => ({ title: `${DOCS[(await params).doc]}: Content Desk` });

export default async function DocPage({ params }: Props) {
  const { doc } = await params;
  // Our own file from the repository, never visitor input, so it is safe to render as HTML.
  const html = marked.parse(readFileSync(join(process.cwd(), `docs/${doc}.md`), 'utf8'), { async: false });
  return (
    <div className="document">
      <header className="masthead">
        <Link className="wordmark" href="/">Content Desk</Link>
        <nav aria-label="Pages">
          {Object.entries(DOCS).filter(([id]) => id !== doc).map(([id, name]) => <Link key={id} className="ghost" href={`/${id}`}>{name}</Link>)}
          <Link className="ghost" href="/">Open the tool</Link>
        </nav>
      </header>
      <main dangerouslySetInnerHTML={{ __html: html }} />
    </div>
  );
}

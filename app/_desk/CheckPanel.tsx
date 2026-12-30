import type { Review } from '@/lib/check';

type Props = { review: Review; long: { label: string }[]; hasLink: boolean; onShow: (quote: string) => void };

export function CheckPanel({ review, long, hasLink, onShow }: Props) {
  const problems = [
    ...review.numbers.map((n) => `“${n}” is not a number in the article${review.yours.length ? ' or your points' : ''}.`),
    ...review.broken.map((s) => `“${s.phrase}”: the AI’s quote for this doesn’t match the article word for word. Check it yourself.`),
    ...long.map((f) => `${f.label} is over the limit.`),
  ];
  return (
    <div className="check">
      <p className={`verdict ${problems.length ? 'bad' : review.unlinked.length ? '' : 'good'}`} role="status">
        {problems.length
          ? `${problems.length} to fix or check before publishing`
          : review.unlinked.length
            ? `Numbers and quotes check out. ${review.unlinked.length} ${review.unlinked.length === 1 ? 'sentence' : 'sentences'} to check yourself.`
            : review.yours.length ? 'Every statement is backed by the article or by a point you added' : 'Every statement is backed by the article'}
      </p>
      {problems.length > 0 && <ul className="problems">{problems.map((p) => <li key={p}>{p}</li>)}</ul>}
      {review.linked.length > 0 && (
        <>
          <h3>Backed by the article</h3>
          <ul className="linked">
            {review.linked.map((s) => (
              <li key={s.phrase}><button onClick={() => onShow(s.quote)}><span>{s.phrase}</span></button></li>
            ))}
          </ul>
        </>
      )}
      {review.yours.length > 0 && (
        <>
          <h3>From the points you added, not the article</h3>
          <ul>{review.yours.map((s) => <li key={s.phrase}>{s.phrase}</li>)}</ul>
        </>
      )}
      {!hasLink && <p>Your link is not in this copy.</p>}
      {review.unlinked.length > 0 && (
        <details>
          <summary>Show {review.unlinked.length === 1 ? 'the sentence' : `the ${review.unlinked.length} sentences`} to check yourself</summary>
          <p>The tool found no passage in the article for these. They may be fine, such as an opening line or an opinion, but read them before you publish.</p>
          <ul>{review.unlinked.map((s) => <li key={s}>“{s}”</li>)}</ul>
        </details>
      )}
    </div>
  );
}

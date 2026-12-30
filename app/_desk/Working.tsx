import { useEffect, useState } from 'react';

const SLOW_SECONDS = 25;

/** Shows that something is happening: a moving highlighter, a seconds counter, and a note when it runs long. */
export function Working({ children, lines = 0 }: { children: React.ReactNode; lines?: number }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1_000)), 1_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="working">
      <div className="working-head">
        <p role="status">{children}{seconds >= SLOW_SECONDS && ' Still working. Free models can be slow when they are busy.'}</p>
        <span aria-hidden="true">{seconds}s</span>
      </div>
      <div className="working-lines" aria-hidden="true">
        {Array.from({ length: Math.max(lines, 1) }, (_, i) => <i key={i} className={lines ? undefined : 'thin'} />)}
      </div>
    </div>
  );
}

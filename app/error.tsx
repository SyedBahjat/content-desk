'use client';

import { saveWork } from './_desk/types';

export default function ErrorPage() {
  return (
    <main className="work">
      <h1>Something broke on this page</h1>
      <p>Reloading usually fixes it. If it doesn’t, clear the saved work in this browser and start again.</p>
      <div className="row">
        <button className="primary" onClick={() => location.reload()}>Reload</button>
        <button className="secondary" onClick={() => { saveWork(null); location.reload(); }}>Clear saved work</button>
      </div>
    </main>
  );
}

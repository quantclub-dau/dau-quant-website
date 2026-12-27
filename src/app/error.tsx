"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <main className="wrap inner">
      <h1>Couldn’t load this page</h1>
      <p>Check your connection or try again in a moment.</p>
      <button className="btn primary" onClick={reset}>
        Try again
      </button>
    </main>
  );
}

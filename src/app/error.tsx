'use client';

export default function ErrorPage() {
  return (
    <div role="alert" className="max-w-xl space-y-5 py-10">
      <h1 className="text-3xl">We could not load this page</h1>
      <p className="text-muted">The booking service may be offline. Wait a moment, then try again.</p>
      <button type="button" onClick={() => window.location.reload()} className="btn">Try again</button>
    </div>
  );
}

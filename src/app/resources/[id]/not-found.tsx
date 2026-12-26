import Link from 'next/link';

export default function ResourceNotFound() {
  return (
    <div className="max-w-xl space-y-5 py-10">
      <p className="font-medium text-muted">404</p>
      <h1 className="text-3xl">We could not find that study room</h1>
      <p className="text-muted">The link may be wrong, or the room may have been removed from the catalogue.</p>
      <Link href="/resources" className="btn">Browse study rooms</Link>
    </div>
  );
}

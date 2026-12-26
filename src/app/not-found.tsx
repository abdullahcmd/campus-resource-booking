import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-xl space-y-5 py-10">
      <p className="font-medium text-muted">404</p>
      <h1 className="text-3xl">This page does not exist</h1>
      <Link href="/" className="btn">Go to the home page</Link>
    </div>
  );
}

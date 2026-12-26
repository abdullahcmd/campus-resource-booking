import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Staff only' };

export default function ForbiddenPage() {
  return (
    <div className="max-w-xl space-y-5 py-10">
      <p className="font-medium text-muted">403</p>
      <h1 className="text-3xl">This page is for staff</h1>
      <p className="text-muted">Your account does not have the staff role. Sign in with a staff account to manage bookings.</p>
      <Link href="/dashboard" className="btn">Go to my bookings</Link>
    </div>
  );
}

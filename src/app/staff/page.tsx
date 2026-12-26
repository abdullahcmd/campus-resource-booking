import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { StaffBookings } from '@/components/staff-bookings';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { listAllBookings } from '@/lib/server/api';
import { getIdentity } from '@/lib/server/auth';

export const metadata: Metadata = { title: 'Manage bookings' };

export default async function StaffPage() {
  // Checked again here: middleware alone must not be what protects staff data.
  const identity = await getIdentity();
  if (!identity) redirect('/login?callbackUrl=/staff');
  if (identity.role !== 'staff') redirect('/forbidden');

  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const { data: bookings } = await listAllBookings(identity.accessToken, correlationId);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl">Manage bookings</h1>
        <p className="text-muted">A booking moves from pending to confirmed to completed, and cannot move back.</p>
      </div>
      <StaffBookings bookings={bookings} />
    </div>
  );
}

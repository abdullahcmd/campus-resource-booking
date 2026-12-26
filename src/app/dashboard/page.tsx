import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookingForm, type RoomOption } from '@/components/booking-form';
import { BookingList } from '@/components/booking-list';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { listResources } from '@/lib/server/api';
import { getIdentity } from '@/lib/server/auth';

export const metadata: Metadata = { title: 'My bookings' };

type Props = { searchParams: Promise<{ room?: string | string[] }> };

async function getRoomOptions(): Promise<RoomOption[]> {
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  try {
    const { data } = await listResources({ page: 1, limit: 100 }, { correlationId });
    return data.filter((r) => r.status === 'available').map(({ id, name, building }) => ({ id, name, building }));
  } catch {
    return []; // The bookings list can still be useful, so do not fail the whole page.
  }
}

export default async function DashboardPage({ searchParams }: Props) {
  const identity = await getIdentity();
  if (!identity) redirect('/login?callbackUrl=/dashboard');

  if (identity.role !== 'student') {
    return (
      <div className="max-w-xl space-y-5 py-10">
        <h1 className="text-3xl">Only students make bookings</h1>
        <p className="text-muted">You are signed in as staff, so you have no bookings of your own.</p>
        <Link href="/staff" className="btn">Manage bookings</Link>
      </div>
    );
  }

  const { room } = await searchParams;
  const rooms = await getRoomOptions();

  return (
    <div className="space-y-8">
      <h1 className="text-3xl">My bookings</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[22rem_1fr]">
        {rooms.length > 0 ? (
          <BookingForm rooms={rooms} initialRoomId={typeof room === 'string' ? room : ''} />
        ) : (
          <p role="alert" className="panel p-6">The room list could not be loaded, so you cannot book right now. Reload the page to try again.</p>
        )}
        <section aria-label="Bookings"><BookingList /></section>
      </div>
    </div>
  );
}

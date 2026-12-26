'use client';

import { formatDate, formatTimeRange } from '@/lib/campus-time';
import { isSaving, useMyBookings } from '@/lib/use-bookings';
import { BookingStatusLabel } from './booking-status';

export function BookingList() {
  const { data: bookings, isPending, isError, error, refetch, isFetching } = useMyBookings();

  if (isPending) {
    return (
      <div role="status" className="space-y-3">
        <span className="sr-only">Loading your bookings</span>
        {[1, 2, 3].map((row) => <div key={row} className="panel h-24 motion-safe:animate-pulse" />)}
      </div>
    );
  }

  // Keep showing saved data if only a background refresh failed.
  if (isError && !bookings) {
    return (
      <div role="alert" className="panel space-y-4 p-6">
        <p className="font-medium">We could not load your bookings</p>
        <p className="text-muted">{error.message}</p>
        <button type="button" onClick={() => refetch()} disabled={isFetching} className="btn-quiet">Try again</button>
      </div>
    );
  }

  if (!bookings?.length) {
    return <p className="panel p-6 text-muted">You have no bookings yet. Use the form to book your first room.</p>;
  }

  return (
    <ul aria-label="My bookings" className="space-y-3">
      {bookings.map((booking) => (
        <li
          key={booking.id}
          aria-busy={isSaving(booking)}
          className="panel flex flex-wrap items-start justify-between gap-3 p-5 aria-busy:border-dashed aria-busy:opacity-70"
        >
          <div className="min-w-0 space-y-1">
            <h3 className="font-semibold">{booking.resourceName}</h3>
            <p className="tabular-nums">{formatDate(booking.startTime)}, {formatTimeRange(booking.startTime, booking.endTime)}</p>
            <p className="text-muted break-words">{booking.purpose}</p>
          </div>
          {isSaving(booking) ? <span className="text-sm text-muted">Saving…</span> : <BookingStatusLabel status={booking.status} />}
        </li>
      ))}
    </ul>
  );
}

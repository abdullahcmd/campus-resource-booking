'use client';

import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { formatDate, formatTimeRange } from '@/lib/campus-time';
import { requestJson } from '@/lib/http';
import { BOOKING_STATUSES, type Booking, type BookingStatus } from '@/lib/types';
import { BookingStatusLabel } from './booking-status';

const ACTION: Partial<Record<BookingStatus, string>> = { confirmed: 'Confirm', completed: 'Mark completed' };

const nextStatus = (status: BookingStatus): BookingStatus | undefined =>
  BOOKING_STATUSES[BOOKING_STATUSES.indexOf(status) + 1];

export function StaffBookings({ bookings }: { bookings: Booking[] }) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const changeStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) =>
      requestJson(`/api/staff/bookings/${encodeURIComponent(id)}`, 'PATCH', { status }),
    // Refresh after failures too: someone else may have changed the booking first.
    onSettled: () => startTransition(() => router.refresh()),
  });
  const busy = changeStatus.isPending || refreshing;

  if (bookings.length === 0) return <p className="panel p-6 text-muted">No bookings yet. New requests from students appear here.</p>;

  return (
    <div className="space-y-4">
      {changeStatus.isError && <p role="alert" className="border-l-4 border-busy bg-busy/5 p-3 text-busy">{changeStatus.error.message}</p>}
      <div className="panel overflow-x-auto" tabIndex={0} role="region" aria-label="All bookings">
        <table className="w-full min-w-[46rem] text-left">
          <thead className="border-b border-line text-sm text-muted">
            <tr>
              {['Room', 'Time', 'Student', 'Purpose', 'Status', 'Action'].map((heading) => (
                <th key={heading} scope="col" className="px-4 py-3 font-medium">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => {
              const next = nextStatus(booking.status);
              return (
                <tr key={booking.id} className="border-b border-line last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{booking.resourceName}</th>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                    {formatDate(booking.startTime)}<br />{formatTimeRange(booking.startTime, booking.endTime)}
                  </td>
                  <td className="px-4 py-3">{booking.username}</td>
                  <td className="px-4 py-3">{booking.purpose}</td>
                  <td className="px-4 py-3"><BookingStatusLabel status={booking.status} /></td>
                  <td className="px-4 py-3">
                    {next ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => changeStatus.mutate({ id: booking.id, status: next })}
                        className="btn-quiet whitespace-nowrap"
                      >
                        {ACTION[next]}
                      </button>
                    ) : 'None'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

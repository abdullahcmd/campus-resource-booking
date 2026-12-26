import type { BookingStatus } from '@/lib/types';

const STYLES: Record<BookingStatus, string> = {
  pending: 'bg-signal/25 text-ink',
  confirmed: 'bg-free/10 text-free',
  completed: 'bg-line/60 text-muted',
};

export function BookingStatusLabel({ status }: { status: BookingStatus }) {
  return <span className={`rounded px-2 py-1 text-sm font-medium capitalize ${STYLES[status]}`}>{status}</span>;
}

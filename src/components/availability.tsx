import type { Resource } from '@/lib/types';

export function Availability({ status }: { status: Resource['status'] }) {
  const open = status === 'available';
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${open ? 'text-free' : 'text-busy'}`}>
      <span aria-hidden="true" className={`size-2.5 rounded-full ${open ? 'bg-free' : 'border-2 border-busy'}`} />
      {open ? 'Open for booking' : 'Closed for maintenance'}
    </span>
  );
}

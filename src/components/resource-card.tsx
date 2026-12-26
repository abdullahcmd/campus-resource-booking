import Link from 'next/link';
import type { Resource } from '@/lib/types';
import { Availability } from './availability';

export function ResourceCard({ resource }: { resource: Resource }) {
  return (
    <article className="panel relative flex h-full flex-col gap-3 p-5 transition-colors hover:border-ink">
      <h2 className="text-lg">
        {/* The pseudo-element makes the whole card clickable with a single link. */}
        <Link href={`/resources/${resource.id}`} className="after:absolute after:inset-0">{resource.name}</Link>
      </h2>
      <p className="text-muted">{resource.building}, floor {resource.floor}. Seats {resource.capacity}.</p>
      <p className="text-sm text-muted">{resource.features.join(', ')}</p>
      <div className="mt-auto pt-2"><Availability status={resource.status} /></div>
    </article>
  );
}

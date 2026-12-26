import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Availability } from '@/components/availability';
import { getResource, listResources } from '@/lib/server/api';

// ISR: room details rarely change, so serve cached HTML and refresh it at most once a minute.
export const revalidate = 60;

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  try {
    const { data } = await listResources({ page: 1, limit: 100 }, { revalidate });
    return data.map(({ id }) => ({ id }));
  } catch {
    // The API may be offline during a build. Pages are then generated on first visit.
    return [];
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const room = await getResource((await params).id, revalidate);
  return { title: room?.name ?? 'Study room not found', description: room?.description };
}

export default async function ResourcePage({ params }: Props) {
  const room = await getResource((await params).id, revalidate);
  if (!room) notFound();

  return (
    <article className="max-w-3xl space-y-8">
      <Link href="/resources" className="block w-fit underline underline-offset-4">All study rooms</Link>
      <header className="space-y-3">
        <h1 className="text-4xl">{room.name}</h1>
        <Availability status={room.status} />
        <p className="text-lg text-muted">{room.description}</p>
      </header>
      <dl className="panel grid gap-x-8 gap-y-5 p-6 sm:grid-cols-3">
        <div><dt className="text-sm text-muted">Location</dt><dd className="font-medium">{room.building}, floor {room.floor}</dd></div>
        <div><dt className="text-sm text-muted">Seats</dt><dd className="font-medium">{room.capacity}</dd></div>
        <div><dt className="text-sm text-muted">In the room</dt><dd className="font-medium">{room.features.join(', ')}</dd></div>
      </dl>
      {room.status === 'available' && (
        <Link href={`/dashboard?room=${encodeURIComponent(room.id)}`} className="btn">Book this room</Link>
      )}
    </article>
  );
}

import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Form from 'next/form';
import Link from 'next/link';
import { ResourceCard } from '@/components/resource-card';
import { CORRELATION_HEADER } from '@/lib/correlation';
import { listResources } from '@/lib/server/api';

export const metadata: Metadata = { title: 'Study rooms' };

// SSR: results depend on the query string and must be current on every request.
export const dynamic = 'force-dynamic';

const PAGE_SIZE = 6;

type Props = { searchParams: Promise<{ page?: string | string[]; q?: string | string[] }> };

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value) ?? '';

const pageHref = (page: number, q: string) =>
  `/resources?${new URLSearchParams({ ...(q && { q }), page: String(page) })}`;

export default async function ResourcesPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 100);
  const requested = Number(first(params.page));
  const page = Number.isSafeInteger(requested) && requested > 0 ? requested : 1;
  const correlationId = (await headers()).get(CORRELATION_HEADER) ?? undefined;
  const { data: rooms, meta } = await listResources({ page, limit: PAGE_SIZE, q }, { correlationId });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="text-3xl">Study rooms</h1>
        <Form action="/resources" role="search" className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="q" className="sr-only">Search by room, building or feature</label>
          <input id="q" name="q" type="search" key={q} defaultValue={q} maxLength={100} placeholder="Room, building or feature" className="field sm:w-72" />
          <button type="submit" className="btn">Search</button>
        </Form>
      </div>

      <p role="status" className="text-muted">
        {meta.total} {meta.total === 1 ? 'room' : 'rooms'}{q && <> matching “{q}”. <Link href="/resources" className="text-ink underline underline-offset-4">Clear search</Link></>}
      </p>

      {rooms.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => <li key={room.id}><ResourceCard resource={room} /></li>)}
        </ul>
      ) : (
        <p className="panel p-6">
          {meta.total > 0
            ? <>This page is past the end of the list. <Link href={pageHref(1, q)} className="underline underline-offset-4">Go to the first page</Link></>
            : 'No rooms match. Try a building such as “Library”, or a feature such as “Whiteboard”.'}
        </p>
      )}

      {meta.totalPages > 1 && rooms.length > 0 && (
        <nav aria-label="Pagination" className="flex items-center gap-4">
          {page > 1 && <Link href={pageHref(page - 1, q)} rel="prev" className="btn-quiet">Previous</Link>}
          <span className="tabular-nums">Page {page} of {meta.totalPages}</span>
          {page < meta.totalPages && <Link href={pageHref(page + 1, q)} rel="next" className="btn-quiet">Next</Link>}
        </nav>
      )}
    </div>
  );
}

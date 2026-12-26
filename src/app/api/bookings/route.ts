import { apiFetch } from '@/lib/server/api';
import { readJson, roleRoute } from '@/lib/server/route';
import type { Booking } from '@/lib/types';

export const GET = roleRoute('GET /api/bookings', 'student', async (_req, { identity, correlationId }) => {
  const mine = await apiFetch<{ data: Booking[] }>('/bookings/mine', { token: identity.accessToken, correlationId });
  return Response.json(mine);
});

export const POST = roleRoute('POST /api/bookings', 'student', async (req, { identity, correlationId, log }) => {
  const created = await apiFetch<{ data: Booking }>('/bookings', {
    method: 'POST',
    body: await readJson(req),
    token: identity.accessToken,
    correlationId,
  });
  log.info({ bookingId: created.data?.id }, 'booking created');
  return Response.json(created, { status: 201 });
});

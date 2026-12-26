import { apiFetch } from '@/lib/server/api';
import { readJson, roleRoute } from '@/lib/server/route';
import type { Booking } from '@/lib/types';

export const PATCH = roleRoute<{ id: string }>(
  'PATCH /api/staff/bookings/:id',
  'staff',
  async (req, { params, identity, correlationId }) => {
    const updated = await apiFetch<{ data: Booking }>(`/bookings/${encodeURIComponent(params.id)}/status`, {
      method: 'PATCH',
      body: await readJson(req),
      token: identity.accessToken,
      correlationId,
    });
    return Response.json(updated);
  },
);

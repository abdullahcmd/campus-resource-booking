import { listResources } from '@/lib/server/api';
import { route } from '@/lib/server/route';

export const dynamic = 'force-dynamic';

export const GET = route('GET /api/health', async (_req, { correlationId, log }) => {
  // Uses a public endpoint from the API contract, so any conforming API can be probed.
  const api = await listResources({ page: 1, limit: 1 }, { correlationId, timeoutMs: 3_000 }).then(
    () => 'up' as const,
    () => 'down' as const,
  );
  const healthy = api === 'up';
  log[healthy ? 'info' : 'error']({ dependencies: { api } }, 'health checked');
  return Response.json(
    {
      status: healthy ? 'ok' : 'unavailable',
      uptime: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      dependencies: { api },
    },
    { status: healthy ? 200 : 503, headers: { 'cache-control': 'no-store' } },
  );
});

/** @jest-environment node */
import { GET } from '@/app/api/health/route';

jest.mock('@/lib/server/auth', () => ({ getIdentity: jest.fn() }));

const callHealth = (correlationId = 'test-1') =>
  GET(new Request('http://localhost/api/health', { headers: { 'x-correlation-id': correlationId } }), {
    params: Promise.resolve({}),
  });

beforeEach(() => {
  process.env.API_BASE_URL = 'http://api.test';
});

describe('GET /api/health', () => {
  it('returns 200 and keeps the correlation id when the API is up', async () => {
    global.fetch = jest.fn().mockResolvedValue(Response.json({ data: [], meta: {} }));
    const response = await callHealth();
    expect(response.status).toBe(200);
    expect(response.headers.get('x-correlation-id')).toBe('test-1');
    expect(await response.json()).toEqual({
      status: 'ok',
      uptime: expect.any(Number),
      timestamp: expect.any(String),
      dependencies: { api: 'up' },
    });
  });

  it('returns 503 when the API cannot be reached', async () => {
    global.fetch = jest.fn().mockRejectedValue(new TypeError('fetch failed'));
    const response = await callHealth();
    expect(response.status).toBe(503);
    expect((await response.json()).dependencies).toEqual({ api: 'down' });
  });

  it('replaces an unsafe correlation id', async () => {
    global.fetch = jest.fn().mockResolvedValue(Response.json({ data: [], meta: {} }));
    const response = await callHealth('bad id {"level":60}');
    expect(response.headers.get('x-correlation-id')).toMatch(/^[0-9a-f-]{36}$/);
  });
});

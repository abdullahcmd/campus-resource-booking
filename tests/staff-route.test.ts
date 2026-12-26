/** @jest-environment node */
import { PATCH } from '@/app/api/staff/bookings/[id]/route';
import { getIdentity } from '@/lib/server/auth';

jest.mock('@/lib/server/auth', () => ({ getIdentity: jest.fn() }));

const patch = () =>
  PATCH(
    new Request('http://localhost/api/staff/bookings/b-1', { method: 'PATCH', body: '{"status":"confirmed"}' }),
    { params: Promise.resolve({ id: 'b-1' }) },
  );

describe('PATCH /api/staff/bookings/:id checks the role without middleware', () => {
  beforeEach(() => {
    process.env.API_BASE_URL = 'http://api.test';
    global.fetch = jest.fn().mockResolvedValue(Response.json({ data: { id: 'b-1', status: 'confirmed' } }));
  });

  it.each([
    [401, null],
    [403, { username: 'student1', role: 'student', accessToken: 't' }],
  ] as const)('returns %i and never calls the API', async (status, identity) => {
    jest.mocked(getIdentity).mockResolvedValue(identity);
    expect((await patch()).status).toBe(status);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('returns 200 for staff', async () => {
    jest.mocked(getIdentity).mockResolvedValue({ username: 'staff1', role: 'staff', accessToken: 't' });
    expect((await patch()).status).toBe(200);
  });
});

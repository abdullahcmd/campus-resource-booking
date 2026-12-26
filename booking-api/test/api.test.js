process.env.LOG_LEVEL = 'silent';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const createApp = require('../src/create-app');
const { campusDate, campusDateTime } = require('../src/time');

let server, base, student, staff;

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const login = async (username) =>
  (await call('POST', '/auth/login', { body: { username, password: 'pass1234' } })).body.accessToken;
const slot = (start, end, days = 5) => ({
  resourceId: 'room-102',
  purpose: 'Group study',
  startTime: campusDateTime(campusDate(days), start),
  endTime: campusDateTime(campusDate(days), end),
});

before(async () => {
  server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1`;
  student = await login('student1');
  staff = await login('staff1');
});
after(() => server.close());

test('login returns the role and rejects a wrong password', async () => {
  const ok = await call('POST', '/auth/login', { body: { username: 'staff1', password: 'pass1234' } });
  assert.equal(ok.body.user.role, 'staff');
  const bad = await call('POST', '/auth/login', { body: { username: 'staff1', password: 'nope' } });
  assert.equal(bad.status, 401);
});

test('resources are paginated, searchable and 404 when unknown', async () => {
  const page = await call('GET', '/resources?page=2&limit=6');
  assert.equal(page.body.data.length, 6);
  assert.deepEqual(page.body.meta, { page: 2, limit: 6, total: 14, totalPages: 3 });
  assert.equal((await call('GET', '/resources?q=turing')).body.meta.total, 1);
  assert.equal((await call('GET', '/resources/nope')).status, 404);
});

test('overlapping bookings return 409, adjacent ones are accepted', async () => {
  const book = (start, end) => call('POST', '/bookings', { token: student, body: slot(start, end) });
  assert.equal((await book('10:00', '11:00')).status, 201);
  for (const [start, end] of [['10:30', '11:30'], ['09:30', '10:30'], ['10:15', '10:45'], ['09:00', '12:00']]) {
    const clash = await book(start, end);
    assert.equal(clash.status, 409);
    assert.match(clash.body.error.message, /already booked from 10:00 to 11:00/);
  }
  assert.equal((await book('11:00', '12:00')).status, 201);
  assert.equal((await book('09:00', '10:00')).status, 201);
});

test('invalid bookings return 422', async () => {
  const post = (body) => call('POST', '/bookings', { token: student, body });
  assert.equal((await post({})).status, 422);
  assert.equal((await post(slot('12:00', '11:00'))).status, 422);
  assert.equal((await post(slot('10:00', '11:00', -2))).status, 422);
  assert.equal((await post({ ...slot('10:00', '11:00'), resourceId: 'room-304' })).status, 422);
});

test('roles are enforced', async () => {
  assert.equal((await call('GET', '/bookings/mine')).status, 401);
  assert.equal((await call('GET', '/bookings/mine', { token: staff })).status, 403);
  assert.equal((await call('GET', '/bookings', { token: student })).status, 403);
});

test('status only moves forward', async () => {
  const { id } = (await call('POST', '/bookings', { token: student, body: slot('15:00', '16:00') })).body.data;
  const patch = (status) => call('PATCH', `/bookings/${id}/status`, { token: staff, body: { status } });
  assert.equal((await patch('confirmed')).body.data.status, 'confirmed');
  assert.equal((await patch('pending')).status, 409);
  assert.equal((await patch('completed')).status, 200);
  assert.equal((await patch('bogus')).status, 422);
});

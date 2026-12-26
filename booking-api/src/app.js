const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { randomUUID } = require('node:crypto');
const { z } = require('zod');
const logger = require('./logger');
const { ApiError } = require('./errors');
const { createStore } = require('./store');
const { STATUS_FLOW, createBooking, changeStatus } = require('./booking.service');

const MAX_BOOKING_MS = 4 * 60 * 60 * 1000;

const loginSchema = z.object({ username: z.string().min(1), password: z.string().min(1) });
const listSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  q: z.string().trim().max(100).default(''),
});
const bookingSchema = z
  .object({
    resourceId: z.string().min(1),
    startTime: z.iso.datetime({ offset: true }),
    endTime: z.iso.datetime({ offset: true }),
    purpose: z.string().trim().min(3).max(120),
  })
  .refine((b) => new Date(b.endTime) > new Date(b.startTime), {
    path: ['endTime'], message: 'End time must be after the start time.',
  })
  .refine((b) => new Date(b.startTime) > new Date(), {
    path: ['startTime'], message: 'Start time must be in the future.',
  })
  .refine((b) => new Date(b.endTime) - new Date(b.startTime) <= MAX_BOOKING_MS, {
    path: ['endTime'], message: 'A booking can last at most 4 hours.',
  });
const statusSchema = z.object({ status: z.enum(STATUS_FLOW) });

function parse(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  throw new ApiError(422, 'VALIDATION_ERROR', details[0].message, details);
}

function jwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production');
  return 'development-only-secret';
}

module.exports = function createApp(store = createStore()) {
  const app = express();
  const secret = jwtSecret();
  // Compared against when the user is unknown, so both failures take equal time.
  const dummyHash = bcrypt.hashSync(randomUUID(), 8);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '10kb' }));

  app.use((req, res, next) => {
    const incoming = req.get('x-correlation-id');
    const correlationId = /^[\w.-]{1,64}$/.test(incoming ?? '') ? incoming : randomUUID();
    const started = Date.now();
    res.set('x-correlation-id', correlationId);
    req.log = logger.child({ correlationId, method: req.method, path: req.path });
    res.on('finish', () => {
      req.log.info({ status: res.statusCode, durationMs: Date.now() - started }, 'api request completed');
    });
    next();
  });

  const requireRole = (role) => (req, _res, next) => {
    const [scheme, token] = (req.get('authorization') ?? '').split(' ');
    let claims;
    try {
      if (scheme !== 'Bearer') throw new Error('missing bearer token');
      claims = jwt.verify(token, secret, { algorithms: ['HS256'] });
    } catch {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue.');
    }
    if (claims.role !== role) throw new ApiError(403, 'FORBIDDEN', `Only ${role} accounts can do this.`);
    req.user = { id: claims.sub, username: claims.username, role: claims.role };
    next();
  };

  const v1 = express.Router();

  v1.post('/auth/login', async (req, res) => {
    const { username, password } = parse(loginSchema, req.body);
    const user = store.users.find((u) => u.username === username);
    const valid = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
    if (!user || !valid) throw new ApiError(401, 'INVALID_CREDENTIALS', 'Username or password is incorrect.');
    const accessToken = jwt.sign({ username, role: user.role }, secret, { subject: user.id, expiresIn: '8h' });
    res.json({ accessToken, user: { id: user.id, username, role: user.role } });
  });

  v1.get('/resources', (req, res) => {
    const { page, limit, q } = parse(listSchema, req.query);
    const term = q.toLowerCase();
    const matches = store.rooms.filter((r) =>
      [r.name, r.building, ...r.features].some((text) => text.toLowerCase().includes(term)),
    );
    res.json({
      data: matches.slice((page - 1) * limit, page * limit),
      meta: { page, limit, total: matches.length, totalPages: Math.ceil(matches.length / limit) },
    });
  });

  v1.get('/resources/:id', (req, res) => {
    const room = store.rooms.find((r) => r.id === req.params.id);
    if (!room) throw new ApiError(404, 'NOT_FOUND', 'Study room not found.');
    res.json({ data: room });
  });

  v1.post('/bookings', requireRole('student'), (req, res) => {
    res.status(201).json({ data: createBooking(store, req.user, parse(bookingSchema, req.body)) });
  });

  v1.get('/bookings/mine', requireRole('student'), (req, res) => {
    const mine = store.bookings.filter((b) => b.userId === req.user.id);
    res.json({ data: mine.sort((a, b) => a.startTime.localeCompare(b.startTime)) });
  });

  // Addition to the exam contract: staff need a list before they can change a status.
  v1.get('/bookings', requireRole('staff'), (_req, res) => {
    res.json({ data: [...store.bookings].sort((a, b) => a.startTime.localeCompare(b.startTime)) });
  });

  v1.patch('/bookings/:id/status', requireRole('staff'), (req, res) => {
    res.json({ data: changeStatus(store, req.params.id, parse(statusSchema, req.body).status) });
  });

  app.use('/api/v1', v1);
  app.use((_req, _res, next) => next(new ApiError(404, 'NOT_FOUND', 'Route not found.')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, _next) => {
    if (err instanceof ApiError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
    }
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'INVALID_JSON', message: 'The request body is not valid JSON.' } });
    }
    (req.log ?? logger).error({ err }, 'unhandled error');
    return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } });
  });

  return app;
};

import 'server-only';
import type { Logger } from 'pino';
import { CORRELATION_HEADER, resolveCorrelationId } from '../correlation';
import type { Role } from '../types';
import { UpstreamError } from './api';
import { getIdentity, type Identity } from './auth';
import { logger } from './logger';

type Context<P> = { params: Promise<P> };
type Tools<P> = { params: P; log: Logger; correlationId: string };

const errorResponse = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

/** Adds correlated start and end log lines and turns thrown errors into JSON. */
export function route<P = Record<string, never>>(
  name: string,
  handler: (req: Request, tools: Tools<P>) => Promise<Response>,
) {
  return async (req: Request, context: Context<P>): Promise<Response> => {
    const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
    const log = logger.child({ correlationId, route: name });
    const started = Date.now();
    log.info('handler started');

    let response: Response;
    try {
      response = await handler(req, { params: await context.params, log, correlationId });
    } catch (err) {
      if (err instanceof UpstreamError) {
        log.warn({ code: err.code, status: err.status }, 'booking API refused the request');
        response = errorResponse(err.status, err.code, err.message);
      } else {
        log.error({ err }, 'unhandled error');
        response = errorResponse(500, 'INTERNAL_ERROR', 'Something went wrong. Try again.');
      }
    }
    log.info({ status: response.status, durationMs: Date.now() - started }, 'handler completed');
    response.headers.set(CORRELATION_HEADER, correlationId);
    return response;
  };
}

/** Same as `route`, after checking the caller's role on the server. */
export function roleRoute<P = Record<string, never>>(
  name: string,
  role: Role,
  handler: (req: Request, tools: Tools<P> & { identity: Identity }) => Promise<Response>,
) {
  return route<P>(name, async (req, tools) => {
    const identity = await getIdentity();
    if (!identity) return errorResponse(401, 'UNAUTHENTICATED', 'Your session has ended. Sign in again.');
    if (identity.role !== role) {
      tools.log.warn({ role: identity.role }, 'role check failed');
      return errorResponse(403, 'FORBIDDEN', `Only ${role} accounts can do this.`);
    }
    return handler(req, { ...tools, identity });
  });
}

/** Request body as JSON, or undefined when malformed (the API then answers 422). */
export const readJson = (req: Request): Promise<unknown> => req.json().catch(() => ({}));

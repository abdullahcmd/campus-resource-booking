import 'server-only';
import { CORRELATION_HEADER, resolveCorrelationId } from '../correlation';
import type { Booking, PageMeta, Resource } from '../types';
import { logger } from './logger';

/** An error response from the booking API, or status 503 when it cannot be reached. */
export class UpstreamError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'UpstreamError';
  }
}

type ApiRequest = {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  token?: string;
  correlationId?: string;
  /** Seconds to cache the response (ISR). Omit for no caching. */
  revalidate?: number;
  timeoutMs?: number;
};

/** The only place that talks to the booking API. */
export async function apiFetch<T>(path: string, options: ApiRequest = {}): Promise<T> {
  const { method = 'GET', body, token, revalidate, timeoutMs = 10_000 } = options;
  const correlationId = resolveCorrelationId(options.correlationId);
  const log = logger.child({ correlationId, upstream: `${method} ${path}` });
  const baseUrl = process.env.API_BASE_URL?.replace(/\/+$/, '');
  if (!baseUrl) {
    log.error('API_BASE_URL is not set');
    throw new UpstreamError(503, 'API_NOT_CONFIGURED', 'The booking service is not configured.');
  }

  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/v1${path}`, {
      method,
      headers: {
        accept: 'application/json',
        // Cached responses are shared between requests, so no request id belongs in them.
        ...(revalidate === undefined && { [CORRELATION_HEADER]: correlationId }),
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(token && { authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
      ...(revalidate === undefined ? { cache: 'no-store' as const } : { next: { revalidate } }),
    });
  } catch (err) {
    log.error({ err, durationMs: Date.now() - started }, 'upstream unreachable');
    throw new UpstreamError(503, 'API_UNREACHABLE', 'The booking service is not responding. Try again in a moment.');
  }
  log.info({ status: response.status, durationMs: Date.now() - started }, 'upstream responded');

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new UpstreamError(
      response.status,
      payload?.error?.code ?? 'UPSTREAM_ERROR',
      payload?.error?.message ?? payload?.message ?? 'The booking service returned an error.',
    );
  }
  return payload as T;
}

export function listResources(
  params: { page: number; limit: number; q?: string },
  options?: Pick<ApiRequest, 'correlationId' | 'revalidate' | 'timeoutMs'>,
) {
  const query = new URLSearchParams({ page: String(params.page), limit: String(params.limit), q: params.q ?? '' });
  return apiFetch<{ data: Resource[]; meta: PageMeta }>(`/resources?${query}`, options);
}

/** Returns null when the API answers 404. */
export async function getResource(id: string, revalidate: number): Promise<Resource | null> {
  try {
    const { data } = await apiFetch<{ data: Resource }>(`/resources/${encodeURIComponent(id)}`, { revalidate });
    return data;
  } catch (err) {
    if (err instanceof UpstreamError && err.status === 404) return null;
    throw err;
  }
}

export const listAllBookings = (token: string, correlationId?: string) =>
  apiFetch<{ data: Booking[] }>('/bookings', { token, correlationId });

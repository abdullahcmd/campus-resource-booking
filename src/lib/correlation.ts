export const CORRELATION_HEADER = 'x-correlation-id';

/** Untrusted ids are limited to safe characters so they cannot forge log content. */
export function resolveCorrelationId(incoming: string | null | undefined): string {
  return incoming && /^[\w.-]{1,64}$/.test(incoming) ? incoming : crypto.randomUUID();
}

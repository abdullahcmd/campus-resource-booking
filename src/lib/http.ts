export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'RequestError';
  }
}

/** Calls this app's own Route Handlers from the browser. */
export async function requestJson<T>(url: string, method = 'GET', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new RequestError(0, 'Could not connect. Check your internet connection and try again.');
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new RequestError(response.status, payload?.error?.message ?? 'Something went wrong. Try again.');
  }
  return payload as T;
}

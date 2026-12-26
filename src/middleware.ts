import { getToken } from 'next-auth/jwt';
import { NextResponse, type NextRequest } from 'next/server';
import { CORRELATION_HEADER, resolveCorrelationId } from '@/lib/correlation';
import { logger } from '@/lib/server/logger';

export const config = {
  runtime: 'nodejs', // pino needs Node.js
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.svg).*)'],
};

const isUnder = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const correlationId = resolveCorrelationId(req.headers.get(CORRELATION_HEADER));
  const log = logger.child({ correlationId, method: req.method, path: pathname });
  log.info('request received');

  const respond = (response: NextResponse) => {
    response.headers.set(CORRELATION_HEADER, correlationId);
    return response;
  };

  const staffOnly = isUnder(pathname, '/staff');
  if (staffOnly || isUnder(pathname, '/dashboard')) {
    const token = await getToken({ req });
    if (!token) {
      log.info('redirected to login');
      const login = new URL('/login', req.url);
      login.searchParams.set('callbackUrl', pathname + search);
      return respond(NextResponse.redirect(login));
    }
    if (staffOnly && token.role !== 'staff') {
      log.warn({ role: token.role }, 'staff page refused');
      return respond(NextResponse.rewrite(new URL('/forbidden', req.url), { status: 403 }));
    }
  }

  // Pass the id on so handlers and Server Components log the same one.
  const headers = new Headers(req.headers);
  headers.set(CORRELATION_HEADER, correlationId);
  return respond(NextResponse.next({ request: { headers } }));
}

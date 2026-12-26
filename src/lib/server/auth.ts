import 'server-only';
import type { NextAuthOptions } from 'next-auth';
import { getToken } from 'next-auth/jwt';
import CredentialsProvider from 'next-auth/providers/credentials';
import { cookies, headers } from 'next/headers';
import { z } from 'zod';
import { CORRELATION_HEADER } from '../correlation';
import type { Role } from '../types';
import { apiFetch, UpstreamError } from './api';

const loginResponse = z.object({
  accessToken: z.string().min(1),
  user: z.object({
    id: z.coerce.string().optional(),
    username: z.string().optional(),
    role: z.enum(['student', 'staff']),
  }),
});

export const authOptions: NextAuthOptions = {
  // Matches the 8 hour lifetime of the API's access token.
  session: { strategy: 'jwt', maxAge: 8 * 60 * 60 },
  pages: { signIn: '/login' },
  providers: [
    CredentialsProvider({
      name: 'Campus account',
      credentials: { username: { label: 'Username' }, password: { label: 'Password', type: 'password' } },
      async authorize(credentials) {
        if (!credentials?.username || !credentials.password) return null;
        const { username, password } = credentials;
        try {
          const response = await apiFetch('/auth/login', {
            method: 'POST',
            body: { username, password },
            correlationId: (await headers()).get(CORRELATION_HEADER) ?? undefined,
          });
          const { accessToken, user } = loginResponse.parse(response);
          return { id: user.id ?? username, name: user.username ?? username, role: user.role, accessToken };
        } catch (err) {
          if (err instanceof UpstreamError && err.status < 500) return null;
          throw new Error('ServiceUnavailable');
        }
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.accessToken = user.accessToken;
      }
      return token;
    },
    // The access token is left out on purpose: the browser never needs it.
    session({ session, token }) {
      session.user.id = token.sub ?? '';
      session.user.role = token.role;
      return session;
    },
  },
};

export type Identity = { username: string; role: Role; accessToken: string };

/** Verifies the session cookie. Use in Route Handlers and Server Components. */
export async function getIdentity(): Promise<Identity | null> {
  const req = { cookies: await cookies(), headers: await headers() };
  const token = await getToken({ req: req as unknown as Parameters<typeof getToken>[0]['req'] });
  if (!token?.accessToken) return null;
  return { username: token.name ?? '', role: token.role, accessToken: token.accessToken };
}

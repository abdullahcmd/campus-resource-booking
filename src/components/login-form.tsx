'use client';

import { getSession, signIn } from 'next-auth/react';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';

/** Accepts only paths on this site, so a crafted link cannot redirect elsewhere. */
function safePath(value: string | null): string | null {
  if (!value) return null;
  const url = new URL(value, window.location.origin);
  return url.origin === window.location.origin ? url.pathname + url.search : null;
}

export function LoginForm() {
  const callbackUrl = useSearchParams().get('callbackUrl');
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(undefined);
    try {
      const result = await signIn('credentials', {
        username: form.get('username'),
        password: form.get('password'),
        redirect: false,
      });
      if (!result?.ok) {
        setError(
          result?.error === 'CredentialsSignin'
            ? 'Username or password is incorrect.'
            : 'The booking service is not responding. Try again in a moment.',
        );
        setPending(false);
        return;
      }
      const home = (await getSession())?.user.role === 'staff' ? '/staff' : '/dashboard';
      // A full load drops anything the router cached while signed out.
      window.location.assign(safePath(callbackUrl) ?? home);
    } catch {
      setError('Could not sign in. Check your connection and try again.');
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="panel space-y-5 p-6">
      {error && <p role="alert" className="border-l-4 border-busy bg-busy/5 p-3 text-busy">{error}</p>}
      <div className="space-y-1.5">
        <label htmlFor="username" className="font-medium">Username</label>
        <input id="username" name="username" autoComplete="username" autoCapitalize="none" required className="field" />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="password" className="font-medium">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      <button type="submit" disabled={pending} className="btn w-full">{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

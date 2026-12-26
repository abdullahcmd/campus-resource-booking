'use client';

import { signOut, useSession } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * A Client Component so that reading the session does not force every page that
 * shares this layout to render dynamically.
 */
export function NavBar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const role = session?.user.role;

  const links = [
    { href: '/resources', label: 'Study rooms' },
    ...(role === 'student' ? [{ href: '/dashboard', label: 'My bookings' }] : []),
    ...(role === 'staff' ? [{ href: '/staff', label: 'Manage bookings' }] : []),
  ];

  return (
    <header className="bg-ink text-white">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-4 py-2 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center text-lg font-semibold tracking-tight">
          Campus Study Rooms
        </Link>
        <ul className="flex gap-x-5">
          {links.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={pathname.startsWith(href) ? 'page' : undefined}
                className="flex min-h-11 items-center border-b-2 border-transparent hover:border-white/50 aria-[current=page]:border-signal"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex min-h-11 items-center gap-4">
          {status === 'authenticated' && (
            <>
              <span className="text-sm text-white/80">{session.user.name} ({role})</span>
              <button type="button" onClick={() => signOut({ callbackUrl: '/' })} className="min-h-11 underline underline-offset-4">
                Sign out
              </button>
            </>
          )}
          {status === 'unauthenticated' && (
            <Link href="/login" className="flex min-h-11 items-center underline underline-offset-4">Sign in</Link>
          )}
        </div>
      </nav>
    </header>
  );
}

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/login-form';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-sm space-y-6 py-6">
      <h1 className="text-3xl">Sign in</h1>
      {/* The form reads the query string, so only it waits for the browser. */}
      <Suspense><LoginForm /></Suspense>
    </div>
  );
}

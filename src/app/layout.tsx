import type { Metadata } from 'next';
import { Archivo } from 'next/font/google';
import { Footer } from '@/components/footer';
import { NavBar } from '@/components/nav-bar';
import { Providers } from '@/components/providers';
import './globals.css';

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo' });

export const metadata: Metadata = {
  title: { default: 'Campus Study Rooms', template: '%s | Campus Study Rooms' },
  description: 'Find a study room on campus and book a time slot.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body className="flex min-h-dvh flex-col font-sans">
        <a href="#main" className="btn sr-only focus:not-sr-only focus:absolute focus:m-2">Skip to content</a>
        <Providers>
          <NavBar />
          <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">{children}</main>
        </Providers>
        <Footer />
      </body>
    </html>
  );
}

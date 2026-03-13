import type { Metadata } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: { default: 'Civ V Saves', template: '%s | Civ V Saves' },
  description: 'Browse, share, and discuss Civilization V save files.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <html lang="en">
      <body>
        <Nav user={session?.user ?? null} />
        <main className="max-w-6xl mx-auto px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}

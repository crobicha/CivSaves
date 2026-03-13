import type { Metadata } from 'next';
import './globals.css';
import { Nav } from '@/components/Nav';
import { Providers } from '@/components/Providers';

export const metadata: Metadata = {
  title: { default: 'Civ V Saves', template: '%s | Civ V Saves' },
  description: 'Browse, share, and discuss Civilization V save files.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Nav />
          <main className="max-w-6xl mx-auto px-4 py-8">
            {children}
          </main>
        </Providers>
      </body>
    </html>
  );
}

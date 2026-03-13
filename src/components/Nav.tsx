'use client';

import Link from 'next/link';
import Image from 'next/image';
import { signIn, signOut } from 'next-auth/react';

interface NavProps {
  user: { id: string; name?: string | null; image?: string | null } | null;
}

export function Nav({ user }: NavProps) {
  return (
    <nav className="border-b border-gold/20 bg-ink/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">

        <div className="flex items-center gap-6">
          <Link href="/"
                className="font-display font-bold text-gold-light text-lg tracking-wide hover:text-gold transition-colors">
            Civ V Saves
          </Link>
          <Link href="/"
                className="text-parch/50 text-sm hover:text-parch/80 transition-colors font-body">
            Browse
          </Link>
          <Link href="/upload"
                className="text-parch/50 text-sm hover:text-parch/80 transition-colors font-body">
            Upload
          </Link>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              {user.image && (
                <Image src={user.image} alt={user.name ?? ''} width={28} height={28}
                       className="rounded-full border border-gold/30" />
              )}
              <span className="text-parch/60 text-sm font-body hidden sm:block">{user.name}</span>
              <button
                onClick={() => signOut()}
                className="text-xs text-parch/40 hover:text-parch/70 transition-colors font-mono uppercase tracking-wider">
                Sign out
              </button>
            </>
          ) : (
            <button
              onClick={() => signIn()}
              className="px-3 py-1.5 border border-gold/40 text-gold text-xs font-display uppercase tracking-widest hover:bg-gold/10 transition-colors rounded-sm">
              Sign in
            </button>
          )}
        </div>

      </div>
    </nav>
  );
}

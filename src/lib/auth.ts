import { getServerSession, type NextAuthOptions } from 'next-auth';
import GitHub from 'next-auth/providers/github';
import Google from 'next-auth/providers/google';
import { upsertUser } from './queries';

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  providers: [
    GitHub({ clientId: process.env.AUTH_GITHUB_ID!, clientSecret: process.env.AUTH_GITHUB_SECRET! }),
    Google({ clientId: process.env.AUTH_GOOGLE_ID!, clientSecret: process.env.AUTH_GOOGLE_SECRET! }),
  ],
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        // First sign-in: upsert user in DB and store the UUID
        const user = await upsertUser({
          email: token.email ?? '',
          name: token.name ?? null,
          image: token.picture ?? null,
          provider: account.provider,
          providerAccountId: account.providerAccountId,
        });
        token.dbId = user.id;
      }
      return token;
    },
    session({ session, token }) {
      if (token.dbId && session.user) session.user.id = token.dbId as string;
      return session;
    },
  },
};

export function auth() {
  return getServerSession(authOptions);
}

export { authOptions as handlers };

declare module 'next-auth' {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null };
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    dbId?: string;
  }
}

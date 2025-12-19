import NextAuth from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import GithubProvider from "next-auth/providers/github";

// Validate environment variables
const requiredEnvVars = {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET,
  NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
};

// Log missing variables (only in development)
if (process.env.NODE_ENV === 'development') {
  Object.entries(requiredEnvVars).forEach(([key, value]) => {
    if (!value) {
      console.warn(`⚠️ [NextAuth] Missing environment variable: ${key}`);
    }
  });
}

export const authOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
    GithubProvider({
      clientId: process.env.GITHUB_CLIENT_ID || '',
      clientSecret: process.env.GITHUB_CLIENT_SECRET || '',
    }),
  ],

  callbacks: {
    async signIn({ user, account, profile }) {
      try {
        console.log(`[NextAuth] Sign-in attempt with ${account.provider} for ${user.email}`);

        const endpoint = account.provider === 'google'
          ? 'google-sync'
          : 'github-sync';

        const apiUrl = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/users/${endpoint}`;

        console.log(`[NextAuth] Syncing with backend: ${apiUrl}`);

        const response = await fetch(apiUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          credentials: "include",
          body: JSON.stringify({
            name: user.name || profile?.name || profile?.login || 'User',
            email: user.email,
            image: user.image || profile?.avatar_url,
            googleId: account.provider === 'google' ? account.providerAccountId : undefined,
            githubId: account.provider === 'github' ? account.providerAccountId : undefined,
          }),
        });

        if (!response.ok) {
          console.error(`[NextAuth] Backend sync failed: ${response.status}`);
          const errorText = await response.text();
          console.error(`[NextAuth] Error details:`, errorText);
          // Still allow sign-in even if backend sync fails
          return true;
        }

        const data = await response.json();
        console.log(`[NextAuth] Backend sync successful:`, data.success);

        if (data.success && data.user) {
          // Store user data for jwt callback
          user._id = data.user.id || data.user._id;
          user.role = data.user.role || 'user';
          user.customerID = data.user.customerID;

          console.log(`[NextAuth] User data stored: ID=${user._id}, Role=${user.role}`);
        }

        return true;
      } catch (err) {
        console.error(`[NextAuth] ${account.provider} sync error:`, err);
        // Allow sign-in even if backend sync fails
        return true;
      }
    },

    async jwt({ token, user, account }) {
      // On first sign in, add user data to token
      if (user) {
        token._id = user._id;
        token.role = user.role || 'user';
        token.customerID = user.customerID;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
        token.provider = account.provider;
        token.providerAccountId = account.providerAccountId;

        console.log(`[NextAuth] JWT created for ${user.email} with provider ${account.provider}`);
      }
      return token;
    },

    async session({ session, token }) {
      // Add token data to session for client access
      if (session.user) {
        session.user._id = token._id;
        session.user.role = token.role;
        session.user.customerID = token.customerID;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.image = token.picture;
        session.user.googleId = token.provider === 'google' ? token.providerAccountId : undefined;
        session.user.githubId = token.provider === 'github' ? token.providerAccountId : undefined;
      }
      return session;
    },
  },

  secret: process.env.NEXTAUTH_SECRET,

  pages: {
    signIn: '/',  // Redirect to home page for sign-in
    error: '/',   // Redirect to home page on error
  },

  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },

  debug: process.env.NODE_ENV === 'development',
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };

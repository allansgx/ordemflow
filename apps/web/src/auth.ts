import NextAuth from 'next-auth';
import Keycloak from 'next-auth/providers/keycloak';

const KEYCLOAK_TOKEN_URL = `${process.env.AUTH_KEYCLOAK_ISSUER}/protocol/openid-connect/token`;

function decodeRoles(accessToken: string): string[] {
  const payload = JSON.parse(
    Buffer.from(accessToken.split('.')[1], 'base64').toString(),
  );
  return payload.realm_access?.roles ?? [];
}

async function refreshAccessToken(refreshToken: string) {
  const response = await fetch(KEYCLOAK_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.AUTH_KEYCLOAK_ID!,
      client_secret: process.env.AUTH_KEYCLOAK_SECRET!,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  const tokens = await response.json();
  if (!response.ok) throw tokens;

  return {
    accessToken: tokens.access_token as string,
    accessTokenExpires: Date.now() + tokens.expires_in * 1000,
    // o Keycloak pode não devolver um refresh_token novo; mantém o antigo nesse caso.
    refreshToken: (tokens.refresh_token as string | undefined) ?? refreshToken,
  };
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Keycloak],
  session: { strategy: 'jwt' },
  callbacks: {
    async jwt({ token, account }) {
      // Primeiro login: guarda os tokens que o Keycloak acabou de emitir.
      if (account) {
        return {
          ...token,
          accessToken: account.access_token,
          refreshToken: account.refresh_token,
          accessTokenExpires: account.expires_at
            ? account.expires_at * 1000
            : Date.now(),
          roles: decodeRoles(account.access_token as string),
        };
      }

      // access_token ainda válido, nada a fazer.
      if (Date.now() < (token.accessTokenExpires as number)) {
        return token;
      }

      // Expirou — tenta renovar com o refresh_token.
      if (!token.refreshToken) {
        return { ...token, error: 'RefreshTokenError' as const };
      }

      try {
        const refreshed = await refreshAccessToken(token.refreshToken as string);
        return {
          ...token,
          ...refreshed,
          roles: decodeRoles(refreshed.accessToken),
          error: undefined,
        };
      } catch (error) {
        console.error('Erro ao renovar o access token do Keycloak', error);
        return { ...token, error: 'RefreshTokenError' as const };
      }
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      session.roles = token.roles as string[];
      session.error = token.error as 'RefreshTokenError' | undefined;
      return session;
    },
  },
});

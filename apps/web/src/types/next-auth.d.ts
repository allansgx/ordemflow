export {};

// next-auth's `Session`/`JWT` types are re-exports of @auth/core's, so the
// augmentation has to target those modules directly to be merged in.
declare module '@auth/core/types' {
  interface Session {
    accessToken: string;
    roles: string[];
    error?: 'RefreshTokenError';
  }
}

declare module '@auth/core/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    accessTokenExpires?: number;
    roles?: string[];
    error?: 'RefreshTokenError';
  }
}

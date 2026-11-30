export {};

// next-auth's `Session` type is a re-export of @auth/core's, so the
// augmentation has to target that module directly to be merged in.
declare module '@auth/core/types' {
  interface Session {
    accessToken: string;
    roles: string[];
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    roles?: string[];
  }
}

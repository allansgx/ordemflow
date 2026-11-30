import axios from 'axios';
import { getSession } from 'next-auth/react';
import type { Session } from 'next-auth';

// getSession() is a network call to /api/auth/session every time it's
// invoked. Without this cache, every parallel API request (e.g. a page with
// a few TanStack Query calls) fires its own session fetch.
const SESSION_CACHE_MS = 10_000;
let cachedSession: Session | null = null;
let cachedAt = 0;
let pendingFetch: Promise<Session | null> | null = null;

async function getCachedSession() {
  if (Date.now() - cachedAt < SESSION_CACHE_MS) {
    return cachedSession;
  }
  if (!pendingFetch) {
    // broadcast:false — sem isso, cada busca avisa (via BroadcastChannel)
    // todo SessionProvider montado na página pra buscar de novo, incluindo
    // o nosso próprio, criando um round-trip redundante.
    pendingFetch = getSession({ broadcast: false }).finally(() => {
      pendingFetch = null;
    });
  }
  cachedSession = await pendingFetch;
  cachedAt = Date.now();
  return cachedSession;
}

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api',
});

apiClient.interceptors.request.use(async (config) => {
  const session = await getCachedSession();
  if (session?.accessToken) {
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }
  return config;
});

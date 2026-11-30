'use client';

import { signIn, signOut, useSession } from 'next-auth/react';
import { useEffect } from 'react';

export function UserMenu() {
  const { data: session, status } = useSession();

  // Se a renovação do access token falhou (refresh_token expirado/revogado),
  // o único jeito de recuperar é logar de novo no Keycloak.
  useEffect(() => {
    if (session?.error === 'RefreshTokenError') {
      signIn('keycloak');
    }
  }, [session?.error]);

  if (status === 'loading') {
    return null;
  }

  if (!session) {
    return (
      <button
        onClick={() => signIn('keycloak')}
        className="rounded bg-slate-900 px-4 py-2 text-sm text-white"
      >
        Entrar
      </button>
    );
  }

  return (
    <div className="flex items-center gap-3 text-sm text-slate-600">
      <span>
        {session.user?.name} ({session.roles?.join(', ')})
      </span>
      <button onClick={() => signOut()} className="underline">
        Sair
      </button>
    </div>
  );
}

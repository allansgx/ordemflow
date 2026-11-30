'use client';

import { signIn, signOut, useSession } from 'next-auth/react';

export function UserMenu() {
  const { data: session, status } = useSession();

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

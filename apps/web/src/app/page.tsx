import Link from 'next/link';
import { UserMenu } from './user-menu';

export default function Index() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-8">
      <h1 className="text-3xl font-semibold text-slate-900">OrdemFlow</h1>
      <p className="text-slate-600">
        Sistema de ordens de serviço. Em construção.
      </p>
      <UserMenu />
      <Link href="/clientes" className="text-slate-900 underline">
        Ver clientes
      </Link>
      <Link href="/ordens-servico" className="text-slate-900 underline">
        Ver ordens de serviço
      </Link>
    </main>
  );
}

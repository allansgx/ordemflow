import { auth } from './auth';

export default auth((req) => {
  if (!req.auth) {
    const loginUrl = new URL('/api/auth/signin', req.url);
    loginUrl.searchParams.set('callbackUrl', req.url);
    return Response.redirect(loginUrl);
  }
});

export const config = {
  matcher: ['/clientes/:path*', '/ordens-servico/:path*'],
};

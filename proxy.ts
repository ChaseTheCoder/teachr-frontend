import { auth0 } from './lib/auth0';

// Mounts the Auth0 routes (/auth/login, /auth/logout, /auth/callback, /auth/profile, ...) and rolls the session
export async function proxy(request: Request) {
  return await auth0.middleware(request);
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};

import { Auth0Client } from '@auth0/nextjs-auth0/server';

// Reads AUTH0_DOMAIN, AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET, AUTH0_SECRET and APP_BASE_URL from the environment
export const auth0 = new Auth0Client({
  authorizationParameters: {
    audience: process.env.AUTH0_AUDIENCE,
    scope: 'openid profile email read:plan delete:plans update:plans read:messages',
  },
  // where /auth/login sends users when no returnTo is given (v3 login handler's returnTo)
  signInReturnToPath: '/feed',
  // logged-out visitors get 204 instead of 401, so useUser() returns no user rather than an error
  // (UserContext redirects to login on error, which would bounce every anonymous visitor)
  noContentProfileResponseWhenUnauthenticated: true,
});

// SPA: the refresh token is an httpOnly cookie owned by the API, the access token lives in memory — no SSR.
export const ssr = false;
export const prerender = false;

// Unlike the rest of the app, /lp is prerendered: visitors from social apps see the headline and the
// button from the HTML alone, before any JavaScript. Prices and the promo are filled in by the browser.
export const ssr = true;
export const prerender = true;
// → build/lp/index.html, which static hosts serve for /lp without extra rules
export const trailingSlash = 'always';

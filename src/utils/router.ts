/** The router's `basename` from Vite's `BASE_URL` ("/" in dev, "/sokeeable/" in the production build). */
export const routerBasename = (baseUrl: string): string => (baseUrl.length > 1 ? baseUrl.replace(/\/+$/, '') : '');

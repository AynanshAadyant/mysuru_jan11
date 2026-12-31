interface PagesEnv {
  API: {
    fetch(request: Request): Promise<Response>;
  };
}

/**
 * Proxies all `/api/*` requests from Cloudflare Pages to the `mysuru-jan11-api` Worker
 * over a same-origin Service Binding so `SameSite=Lax` cookies work seamlessly.
 */
export const onRequest = (context: { request: Request; env: PagesEnv }): Promise<Response> => {
  return context.env.API.fetch(context.request);
};

import type { Plugin, ViteDevServer } from "vite-plus";

const readinessProbe = /^\/@vite\/client(?:\?|$)/;
const renderTimeout = 30_000;

async function renderOnce(server: ViteDevServer, appModule: string): Promise<void> {
  const address = server.httpServer?.address();
  if (typeof address !== "object" || address === null) return;
  const host = address.family === "IPv6" ? `[${address.address}]` : address.address;
  const page = fetch(`http://${host}:${address.port}/`, {
    signal: AbortSignal.timeout(renderTimeout),
  }).then((response) => response.text());
  const clientModules = server.environments.client.transformRequest(appModule);
  const results = await Promise.allSettled([page, clientModules]);
  for (const result of results) {
    if (result.status === "rejected") {
      server.config.logger.warn(`ready-when-rendered: ${String(result.reason)}`);
    }
  }
}

export function readyWhenRendered(appModule: string): Plugin {
  return {
    name: "osechi:ready-when-rendered",
    apply: "serve",
    configureServer(server) {
      let rendered: Promise<void> = Promise.resolve();
      server.httpServer?.once("listening", () => {
        rendered = renderOnce(server, appModule);
      });
      server.middlewares.use(async (request, _response, next) => {
        if (request.url !== undefined && readinessProbe.test(request.url)) await rendered;
        next();
      });
    },
  };
}

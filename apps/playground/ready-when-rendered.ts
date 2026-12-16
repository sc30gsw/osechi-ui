import type { Plugin, ViteDevServer } from "vite-plus";

const readinessProbe = /^\/@vite\/client(?:\?|$)/;

async function renderOnce(server: ViteDevServer, clientEntry: string): Promise<void> {
  const address = server.httpServer?.address();
  if (typeof address !== "object" || address === null) return;
  const host = address.family === "IPv6" ? `[${address.address}]` : address.address;
  const page = fetch(`http://${host}:${address.port}/`).then((response) => response.text());
  const clientModules = server.environments.client.transformRequest(clientEntry);
  await Promise.allSettled([page, clientModules]);
}

export function readyWhenRendered(clientEntry: string): Plugin {
  return {
    name: "osechi:ready-when-rendered",
    apply: "serve",
    configureServer(server) {
      let rendered: Promise<void> = Promise.resolve();
      server.httpServer?.once("listening", () => {
        rendered = renderOnce(server, clientEntry);
      });
      server.middlewares.use(async (request, _response, next) => {
        if (request.url !== undefined && readinessProbe.test(request.url)) await rendered;
        next();
      });
    },
  };
}

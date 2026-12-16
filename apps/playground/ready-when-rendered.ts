import { setTimeout as delay } from "node:timers/promises";
import type { Plugin, ViteDevServer } from "vite-plus";

const readinessProbe = /^\/@vite\/client(?:\?|$)/;
const moduleScript = /<script[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g;
const virtualModulePrefix = "/@id/";
const renderTimeout = 30_000;

async function renderAndTransform(server: ViteDevServer): Promise<void> {
  const address = server.httpServer?.address();
  if (typeof address !== "object" || address === null) return;
  const host = address.family === "IPv6" ? `[${address.address}]` : address.address;
  const page = await (await fetch(`http://${host}:${address.port}/`)).text();
  const entries = [...page.matchAll(moduleScript)].map(([, source]) =>
    source.startsWith(virtualModulePrefix) ? source.slice(virtualModulePrefix.length) : source,
  );
  const client = server.environments.client;
  const warmed = new Set<string>();
  const warm = async (url: string): Promise<void> => {
    if (warmed.has(url)) return;
    warmed.add(url);
    await client.transformRequest(url);
    const imported = (await client.moduleGraph.getModuleByUrl(url))?.importedModules ?? [];
    await Promise.all(
      [...imported].flatMap(({ url: next }) => (next.startsWith("/") ? [warm(next)] : [])),
    );
  };
  await Promise.all(entries.map(warm));
}

async function renderOnce(server: ViteDevServer): Promise<void> {
  const timeout = new AbortController();
  const timedOut = delay(renderTimeout, undefined, { signal: timeout.signal }).then(() => {
    throw new Error(`the page did not render within ${renderTimeout} ms`);
  });
  try {
    await Promise.race([renderAndTransform(server), timedOut]);
  } catch (error) {
    server.config.logger.warn(`ready-when-rendered: ${String(error)}`);
  } finally {
    timeout.abort();
    timedOut.catch(() => undefined);
  }
}

export function readyWhenRendered(): Plugin {
  return {
    name: "osechi:ready-when-rendered",
    apply: "serve",
    configureServer(server) {
      let rendered: Promise<void> = Promise.resolve();
      server.httpServer?.once("listening", () => {
        rendered = renderOnce(server);
      });
      server.middlewares.use(async (request, _response, next) => {
        if (request.url !== undefined && readinessProbe.test(request.url)) await rendered;
        next();
      });
    },
  };
}

import { setTimeout as delay } from "node:timers/promises";
import type { Plugin, ViteDevServer } from "vite-plus";

const readinessProbe = "@vite/client";
const moduleScript = /<script[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g;
const virtualModulePrefix = "/@id/";
const renderTimeout = 30_000;

async function renderAndTransform(server: ViteDevServer): Promise<void> {
  const address = server.httpServer?.address();
  if (typeof address !== "object" || address === null) return;
  const host = address.family === "IPv6" ? `[${address.address}]` : address.address;
  const { base } = server.config;
  const page = await (await fetch(`http://${host}:${address.port}${base}`)).text();
  const entries = [...page.matchAll(moduleScript)].map(([, source]) => {
    const unprefixed = source.startsWith(base) ? `/${source.slice(base.length)}` : source;
    return unprefixed.startsWith(virtualModulePrefix)
      ? unprefixed.slice(virtualModulePrefix.length)
      : unprefixed;
  });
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
        const probe = `${server.config.base}${readinessProbe}`;
        const asked = request.url?.split("?")[0];
        if (asked === probe) await rendered;
        next();
      });
    },
  };
}

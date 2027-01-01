import { join } from "node:path";
import solid from "@solidjs/vite-plugin";
import { build, type Plugin } from "vite-plus";
import type { BrowserCommand } from "vite-plus/test/node";

export type ServerPage = {
  readonly html: string;
  readonly boot: string;
  readonly client: string;
};

type ServerModule = Pick<ServerPage, "boot"> & { readonly html: (props: object) => string };

declare module "vite-plus/test/browser" {
  interface BrowserCommands {
    serverPageOf: (component: string, props: object) => Promise<ServerPage>;
  }
}

const packageRoot = join(import.meta.dirname, "..");
const entryId = "virtual:server-page";
const resolvedEntryId = `\0${entryId}.js`;

const entries = {
  server: `import { createComponent, generateHydrationScript, renderToString } from "@solidjs/web";
export const boot = generateHydrationScript();
export const html = (props) => renderToString(() => createComponent(Component, props));`,
  client: `import { createComponent, hydrate } from "@solidjs/web";
export const start = (props, host) => hydrate(() => createComponent(Component, props), host);`,
} as const;

function entryPlugin(component: string, side: keyof typeof entries): Plugin {
  const built = join(packageRoot, "dist", `${component}.jsx`);
  return {
    name: "server-page-entry",
    resolveId: (id) => (id === entryId ? resolvedEntryId : undefined),
    load: (id) =>
      id === resolvedEntryId
        ? `import { ${component} as Component } from ${JSON.stringify(built)};\n${entries[side]}`
        : undefined,
  };
}

async function bundled(component: string, side: keyof typeof entries): Promise<string> {
  const isServer = side === "server";
  const outputs = await build({
    root: packageRoot,
    configFile: false,
    logLevel: "warn",
    plugins: [entryPlugin(component, side), solid({ ssr: true })],
    ...(isServer && { ssr: { noExternal: true } }),
    build: {
      write: false,
      minify: false,
      ssr: isServer,
      rolldownOptions: {
        input: entryId,
        preserveEntrySignatures: "strict",
        output: { format: "es", codeSplitting: false },
      },
    },
  });
  const [chunk] = [outputs].flat().flatMap((each) => ("output" in each ? each.output : []));
  if (chunk?.type !== "chunk") throw new Error(`the ${side} build of ${component} gave no script.`);
  return chunk.code;
}

async function builtPage(component: string) {
  const [server, client] = await Promise.all([
    bundled(component, "server"),
    bundled(component, "client"),
  ]);
  const encoded = Buffer.from(server).toString("base64");
  const { boot, html }: ServerModule = await import(`data:text/javascript;base64,${encoded}`);
  return { boot, html, client };
}

const pages = new Map<string, ReturnType<typeof builtPage>>();

const serverPageOf: BrowserCommand<[component: string, props: object]> = async (
  _context,
  component,
  props,
): Promise<ServerPage> => {
  const page = pages.get(component) ?? builtPage(component);
  pages.set(component, page);
  const { boot, client, html } = await page;
  return { html: html(props), boot, client };
};

export const serverPageCommands = { serverPageOf };

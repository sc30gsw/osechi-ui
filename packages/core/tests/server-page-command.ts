import { stat } from "node:fs/promises";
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
    serverPageOf: (component: string, props: object, forAgents?: boolean) => Promise<ServerPage>;
  }
}

const packageRoot = join(import.meta.dirname, "..");
const entryId = "virtual:server-page";
const resolvedEntryId = `\0${entryId}.js`;

const entries = {
  server: `import { createComponent, generateHydrationScript, renderToString } from "@solidjs/web";
export const boot = generateHydrationScript();
export const html = (props) => renderToString(() => drawn(props));`,
  client: `import { createComponent, hydrate } from "@solidjs/web";
export const start = (props, host) => hydrate(() => drawn(props), host);`,
} as const;

const builtFile = (component: string) => join(packageRoot, "dist", `${component}.jsx`);

type Drawn = { readonly component: string; readonly forAgents: boolean };

const drawnBy = ({ component, forAgents }: Drawn) =>
  [
    `import { ${component} as Component } from ${JSON.stringify(builtFile(component))};`,
    forAgents
      ? `import { AgentFields } from ${JSON.stringify(builtFile("agent"))};
const drawn = (props) => createComponent(AgentFields, { get children() { return createComponent(Component, props); } });`
      : "const drawn = (props) => createComponent(Component, props);",
  ].join("\n");

function entryPlugin(of: Drawn, side: keyof typeof entries): Plugin {
  return {
    name: "server-page-entry",
    resolveId: (id) => (id === entryId ? resolvedEntryId : undefined),
    load: (id) => (id === resolvedEntryId ? `${drawnBy(of)}\n${entries[side]}` : undefined),
  };
}

async function bundled(of: Drawn, side: keyof typeof entries): Promise<string> {
  const isServer = side === "server";
  const outputs = await build({
    root: packageRoot,
    configFile: false,
    logLevel: "warn",
    plugins: [entryPlugin(of, side), solid({ ssr: true })],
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
  if (chunk?.type !== "chunk")
    throw new Error(`the ${side} build of ${of.component} gave no script.`);
  return chunk.code;
}

async function builtPage(of: Drawn) {
  const [server, client] = await Promise.all([bundled(of, "server"), bundled(of, "client")]);
  const encoded = Buffer.from(server).toString("base64");
  const { boot, html }: ServerModule = await import(`data:text/javascript;base64,${encoded}`);
  return { boot, html, client };
}

type BuiltPage = { readonly builtAt: number; readonly page: ReturnType<typeof builtPage> };

const pages = new Map<string, BuiltPage>();

async function pageOfTheBuild(of: Drawn) {
  const { component, forAgents } = of;
  const key = forAgents ? `${component} for agents` : component;
  const built = await Promise.all([component, "agent"].map((name) => stat(builtFile(name))));
  const builtAt = Math.max(...built.map(({ mtimeMs }) => mtimeMs));
  const known = pages.get(key);
  if (known?.builtAt === builtAt) return known.page;
  const page = builtPage(of);
  pages.set(key, { builtAt, page });
  return page;
}

const serverPageOf: BrowserCommand<
  [component: string, props: object, forAgents?: boolean]
> = async (_context, component, props, forAgents = false): Promise<ServerPage> => {
  const { boot, client, html } = await pageOfTheBuild({ component, forAgents });
  return { html: html(props), boot, client };
};

export const serverPageCommands = { serverPageOf };

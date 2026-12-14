import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { promisify } from "node:util";
import { createComponent, renderToString } from "@solidjs/web";
import type { Browser } from "playwright";
import postcss from "postcss";
import { afterAll, describe, expect, test } from "vite-plus/test";
import { library } from "../../../packages/core/tests/built-library";
import { hostLayerOrder } from "../../../packages/core/src/layers.ts";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const run = promisify(execFile);
const stylesheet = join(import.meta.dirname, "../../../packages/core/dist/styles.css");
const tailwindStylesheet = createRequire(import.meta.url).resolve("tailwindcss/index.css");
const tailwindCli = join(import.meta.dirname, "../node_modules/.bin/tailwindcss");
const scratch = mkdtempSync(join(import.meta.dirname, "../node_modules/.tailwind-consumer-"));
const origin = "http://tailwind-consumer.test";
const utility = "bg-[rgb(1,2,3)]";
const utilityColour = "rgb(1, 2, 3)";
const appsOwnColour = "rgb(4, 5, 6)";
const librarysOwnRuleBeaten = "the library's own background";

type Position = "before" | "after";

const importsOf: Record<Position, string> = {
  before: `@import "${stylesheet}";\n@import "${tailwindStylesheet}" source(none);\n@source inline("${utility}");\n`,
  after: `@import "${tailwindStylesheet}" source(none);\n@import "${stylesheet}";\n@source inline("${utility}");\n`,
};

const libraryAlone = readFileSync(stylesheet, "utf8");
const builds = new Map<Position, Promise<string>>();

function builtWith(position: Position): Promise<string> {
  let build = builds.get(position);
  if (build === undefined) {
    const input = join(scratch, `${position}.css`);
    const output = join(scratch, `${position}.out.css`);
    writeFileSync(input, importsOf[position]);
    build = run(tailwindCli, ["--input", input, "--output", output]).then(() =>
      readFileSync(output, "utf8"),
    );
    builds.set(position, build);
  }
  return build;
}

afterAll(() => rmSync(scratch, { recursive: true, force: true }));

function layerStatementsOf(css: string): string[] {
  const statements: string[] = [];
  postcss.parse(css).each((node) => {
    if (node.type === "atrule" && node.name === "layer" && node.nodes === undefined) {
      statements.push(node.params.replaceAll(/\s+/g, " "));
    }
  });
  return statements;
}

const markup = renderToString(() =>
  createComponent(library.Box, {
    get children() {
      return [
        createComponent(library.Button, { class: utility, children: "Utility" }),
        createComponent(library.Button, { class: "mine", children: "Own class" }),
        createComponent(library.Button, { children: librarysOwnRuleBeaten }),
      ];
    },
  }),
);

function pageWith(css: string): string {
  return `<!doctype html><html><head><style>${css}\n.mine{background-color:${appsOwnColour}}</style></head><body>${markup}</body></html>`;
}

async function backgrounds(browser: Browser, css: string): Promise<Record<string, string>> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.route(`${origin}/**`, (route) =>
    route.fulfill({ contentType: "text/html", body: pageWith(css) }),
  );
  await opened(page, origin, "load");
  const read = (name: string) =>
    page
      .getByRole("button", { name })
      .evaluate((button) => getComputedStyle(button).backgroundColor);
  const found = {
    utility: await read("Utility"),
    ownClass: await read("Own class"),
    library: await read(librarysOwnRuleBeaten),
  };
  await context.close();
  return found;
}

describe.each<Position>(["before", "after"])(
  "with the library's stylesheet imported %s Tailwind's in one build",
  (position) => {
    test(
      "the first order statement of the built stylesheet is the host's, theme, base, components, utilities",
      { tags: ["rule:stylesheet-starts-one-order"] },
      async () => {
        const [first, ...rest] = layerStatementsOf(await builtWith(position)).filter(
          (statement) => statement !== "properties",
        );

        expect(first).toBe(hostLayerOrder.replace(/^@layer /, "").replace(/;$/, ""));
        expect(rest.filter((statement) => /\b(ui-sdk|osechi)\b/.test(statement))).toEqual([]);
      },
    );

    inEveryEngine((browser) => {
      test(
        "a Tailwind utility and an unlayered class of the app beat the library's own background, which the library's Button still has without them",
        { tags: ["rule:stylesheet-starts-one-order"] },
        async () => {
          const found = await backgrounds(browser(), await builtWith(position));

          expect(found.utility).toBe(utilityColour);
          expect(found.ownClass).toBe(appsOwnColour);
          expect(found.library).toBe((await backgrounds(browser(), libraryAlone)).library);
          expect(found.library).not.toBe(utilityColour);
          expect(found.library).not.toBe(appsOwnColour);
          expect(found.library).not.toBe("rgba(0, 0, 0, 0)");
        },
      );
    });
  },
);

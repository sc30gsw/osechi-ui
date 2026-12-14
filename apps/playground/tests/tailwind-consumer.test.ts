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
type Declaration = "declared" | "undeclared";

const appsOrder = "@layer theme, base, ui-sdk, osechi, components, utilities;";
const imports = {
  before: `@import "${stylesheet}";\n@import "${tailwindStylesheet}" source(none);`,
  after: `@import "${tailwindStylesheet}" source(none);\n@import "${stylesheet}";`,
};

function inputOf(position: Position, declaration: Declaration): string {
  const order = declaration === "declared" ? `${appsOrder}\n` : "";
  return `${order}${imports[position]}\n@source inline("${utility}");\n`;
}

const libraryAlone = readFileSync(stylesheet, "utf8");
const builds = new Map<string, Promise<string>>();

function builtWith(position: Position, declaration: Declaration): Promise<string> {
  const name = `${declaration}-${position}`;
  let build = builds.get(name);
  if (build === undefined) {
    const input = join(scratch, `${name}.css`);
    const output = join(scratch, `${name}.out.css`);
    writeFileSync(input, inputOf(position, declaration));
    build = run(tailwindCli, ["--input", input, "--output", output]).then(() =>
      readFileSync(output, "utf8"),
    );
    builds.set(name, build);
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

const plain = "rgba(0, 0, 0, 0)";

describe.each<Position>(["before", "after"])(
  "with the app's order statement and the library's stylesheet imported %s Tailwind's in one build",
  (position) => {
    test(
      "the built stylesheet keeps the app's order statement first, before Tailwind's own and the library's",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const [first] = layerStatementsOf(await builtWith(position, "declared"));

        expect(first).toBe(appsOrder.replace(/^@layer /, "").replace(/;$/, ""));
      },
    );

    inEveryEngine((browser) => {
      test(
        "a Tailwind utility and an unlayered class of the app beat the library's own background, which beats Tailwind's reset, so the library's Button still has it",
        { tags: ["rule:tailwind-layer-declaration"] },
        async () => {
          const found = await backgrounds(browser(), await builtWith(position, "declared"));

          expect(found.utility).toBe(utilityColour);
          expect(found.ownClass).toBe(appsOwnColour);
          expect(found.library).toBe((await backgrounds(browser(), libraryAlone)).library);
          expect(found.library).not.toBe(utilityColour);
          expect(found.library).not.toBe(appsOwnColour);
          expect(found.library).not.toBe(plain);
        },
      );
    });
  },
);

describe("without the app's order statement", () => {
  inEveryEngine((browser) => {
    test(
      "the library's stylesheet imported before Tailwind's ranks below Tailwind's reset, which clears a Button's background, as the README says",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const found = await backgrounds(browser(), await builtWith("before", "undeclared"));

        expect(found.library).toBe(plain);
      },
    );

    test(
      "the library's stylesheet imported after Tailwind's ranks above Tailwind's utilities, which then lose to it, as the README says",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const found = await backgrounds(browser(), await builtWith("after", "undeclared"));

        expect(found.utility).not.toBe(utilityColour);
      },
    );
  });
});

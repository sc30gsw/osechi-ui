import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { promisify } from "node:util";
import { createComponent, renderToString } from "@solidjs/web";
import type { Browser } from "playwright";
import postcss from "postcss";
import { afterAll, beforeAll, describe, expect, test } from "vite-plus/test";
import { builtStylesheet, library } from "../../../packages/core/tests/built-library";
import { opened } from "#/tests/support/opening.ts";
import { inEveryEngine } from "#/tests/support/playground.ts";

const run = promisify(execFile);
const tailwindStylesheet = createRequire(import.meta.url).resolve("tailwindcss/index.css");
const tailwindCli = join(import.meta.dirname, "../node_modules/.bin/tailwindcss");
const origin = "http://tailwind-consumer.test";
const utility = "bg-[rgb(1,2,3)]";
const utilityColour = "rgb(1, 2, 3)";
const appsOwnColour = "rgb(4, 5, 6)";
const librarysOwnRuleBeaten = "the library's own background";
const plain = "rgba(0, 0, 0, 0)";

type Position = "before" | "after";
type Recipe = "declared" | "undeclared" | "entry";

const appsLayers = "ui-sdk, theme, base, osechi, components, utilities";
const tailwindsLayers = "theme, base, components, utilities";
const librarysLayers = "ui-sdk, osechi";
const tailwindsImport = `@import "${tailwindStylesheet}" source(none);`;

function inputOf(position: Position, recipe: Recipe): string {
  const order = recipe === "declared" ? `@layer ${appsLayers};\n` : "";
  const library = `@import "@osechi/core/${recipe === "entry" ? "tailwind" : "styles"}.css";`;
  const imports = position === "before" ? [library, tailwindsImport] : [tailwindsImport, library];
  return `${order}${imports.join("\n")}\n@source inline("${utility}");\n`;
}

let scratch = "";
beforeAll(() => {
  scratch = mkdtempSync(join(import.meta.dirname, "../node_modules/.tailwind-consumer-"));
});
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

const builds = new Map<string, Promise<string>>();

function builtWith(position: Position, recipe: Recipe): Promise<string> {
  const name = `${recipe}-${position}`;
  let build = builds.get(name);
  if (build === undefined) {
    const input = join(scratch, `${name}.css`);
    const output = join(scratch, `${name}.out.css`);
    writeFileSync(input, inputOf(position, recipe));
    build = run(tailwindCli, ["--input", input, "--output", output]).then(() =>
      readFileSync(output, "utf8"),
    );
    builds.set(name, build);
  }
  return build;
}

function statementsBeforeBlocks(css: string): string[] {
  const statements: string[] = [];
  for (const node of postcss.parse(css).nodes) {
    if (node.type === "comment") continue;
    if (node.type !== "atrule" || node.name !== "layer" || node.nodes !== undefined) break;
    statements.push(node.params.replaceAll(/\s+/g, " "));
  }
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

const themedSpacing = "7px";
const containerWidth = 600;

const themedMarkup = renderToString(() =>
  createComponent(library.OsechiProvider, {
    theme: { spacing: { md: themedSpacing } },
    get children() {
      return createComponent(library.Grid, {
        type: "container",
        breakpoints: { xs: "5em", sm: "10em", md: "20em", lg: "60em", xl: "70em" },
        get children() {
          return [
            createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Half" }),
            createComponent(library.GridCol, { span: { base: 12, md: 6 }, children: "Other half" }),
          ];
        },
      });
    },
  }),
);

type Placement = "in the head" | "after the markup";

function themedPageWith(css: string, placement: Placement): string {
  const sheet = `<style>${css}</style>`;
  const body = `<div style="width:${containerWidth}px">${themedMarkup}</div>`;
  return placement === "in the head"
    ? `<!doctype html><html><head>${sheet}</head><body>${body}</body></html>`
    : `<!doctype html><html><head></head><body>${body}${sheet}</body></html>`;
}

type RunTimeLooks = { spacing: string; columnShare: number };

async function runTimeLooks(browser: Browser, html: string): Promise<RunTimeLooks> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route(`${origin}/**`, (route) =>
      route.fulfill({ contentType: "text/html", body: html }),
    );
    await opened(page, origin, "load");
    return {
      spacing: await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--osechi-spacing-md"),
      ),
      columnShare: await page
        .getByText("Half", { exact: true })
        .evaluate(
          (column) =>
            column.getBoundingClientRect().width /
            (column.parentElement?.getBoundingClientRect().width ?? 1),
        ),
    };
  } finally {
    await context.close();
  }
}

type Looks = { utility: string; ownClass: string; library: string; libraryHeight: string };

async function looks(browser: Browser, css: string): Promise<Looks> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.route(`${origin}/**`, (route) =>
      route.fulfill({ contentType: "text/html", body: pageWith(css) }),
    );
    await opened(page, origin, "load");
    const read = (name: string, property: "backgroundColor" | "height") =>
      page
        .getByRole("button", { name })
        .evaluate((button, key) => getComputedStyle(button)[key], property);
    return {
      utility: await read("Utility", "backgroundColor"),
      ownClass: await read("Own class", "backgroundColor"),
      library: await read(librarysOwnRuleBeaten, "backgroundColor"),
      libraryHeight: await read(librarysOwnRuleBeaten, "height"),
    };
  } finally {
    await context.close();
  }
}

describe.each<Position>(["before", "after"])(
  "with the app's order statement and the library's stylesheet imported %s Tailwind's in one build",
  (position) => {
    test(
      "the built stylesheet states the app's order before any layer block, and before Tailwind's own statement and the library's",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const statements = statementsBeforeBlocks(await builtWith(position, "declared"));
        const app = statements.indexOf(appsLayers);

        expect(app).toBeGreaterThanOrEqual(0);
        expect(statements.slice(0, app)).not.toContain(tailwindsLayers);
        expect(statements.slice(0, app)).not.toContain(librarysLayers);
      },
    );
  },
);

inEveryEngine((browser) => {
  let alone: Promise<Looks> | undefined;
  const libraryAlone = () => (alone ??= looks(browser(), builtStylesheet));

  describe.each([
    ...(["before", "after"] as const).map((position) => ({
      position,
      recipe: "declared" as const,
      imported: "the app's order statement and the library's stylesheet",
    })),
    ...(["before", "after"] as const).map((position) => ({
      position,
      recipe: "entry" as const,
      imported: "the library's Tailwind entry and no order statement of the app's",
    })),
  ])("with $imported imported $position Tailwind's", ({ position, recipe }) => {
    test(
      "a Tailwind utility and an unlayered class of the app beat the library's own background, which beats Tailwind's reset, so the library's Button still has it",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const found = await looks(browser(), await builtWith(position, recipe));
        const own = (await libraryAlone()).library;

        expect(own).not.toBe(plain);
        expect(found.utility).toBe(utilityColour);
        expect(found.ownClass).toBe(appsOwnColour);
        expect(found.library).toBe(own);
      },
    );
  });

  describe("with the library's stylesheet and no order statement of the app's", () => {
    test(
      "the library's stylesheet imported before Tailwind's ranks below Tailwind's reset, which clears a Button's background while the Button keeps the library's height, as the README says",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const found = await looks(browser(), await builtWith("before", "undeclared"));

        expect(found.library).toBe(plain);
        expect(found.libraryHeight).toBe((await libraryAlone()).libraryHeight);
      },
    );

    test(
      "the library's stylesheet imported after Tailwind's ranks above Tailwind's utilities, which then lose to the library's own background, as the README says",
      { tags: ["rule:tailwind-layer-declaration"] },
      async () => {
        const found = await looks(browser(), await builtWith("after", "undeclared"));

        expect(found.utility).toBe((await libraryAlone()).library);
      },
    );
  });

  describe.each(
    (["before", "after"] as const).flatMap((position) =>
      (["in the head", "after the markup"] as const).map((placement) => ({ position, placement })),
    ),
  )(
    "with the library's Tailwind entry imported $position Tailwind's and the built stylesheet placed $placement",
    ({ position, placement }) => {
      test(
        "the provider's theme and a container query's column span, which the page's markup writes at run time, beat the library's defaults",
        { tags: ["rule:tailwind-layer-declaration"] },
        async () => {
          const found = await runTimeLooks(
            browser(),
            themedPageWith(await builtWith(position, "entry"), placement),
          );

          expect(found.spacing).toBe(themedSpacing);
          expect(found.columnShare).toBeGreaterThan(0.4);
          expect(found.columnShare).toBeLessThan(0.5);
        },
      );
    },
  );
});

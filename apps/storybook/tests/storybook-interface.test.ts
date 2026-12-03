import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page } from "playwright";
import type { StoryIndexEntry } from "storybook/internal/types";
import { afterAll, beforeAll, describe, expect, test } from "vite-plus/test";
import { libraryComponentProps } from "../../../scripts/component-props.ts";
import { storybookAppManifest } from "../../../scripts/release-sources.ts";
import { manifestAt } from "../../../scripts/repository.ts";
import { variantAttribute } from "../../../packages/core/src/color-table.ts";
import { inEveryEngine } from "../../../tests/support/served-app.ts";
import { wcag2AAndAATags } from "../../../tests/support/browser-gates.ts";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";
import { childRunMargin, runVp } from "#/tests/support/child-runs.ts";
import { serveDirectory } from "#/tests/support/static-server.ts";
import { collectTelemetry, telemetryUrlVariable } from "#/tests/support/telemetry-collector.ts";
import { staticStorybookDirectory } from "#/tests/support/test-servers.ts";

const staticBuildScript = "build-storybook";
const scriptsRunUnderTheCollector = [staticBuildScript];
const buildTimeout = 300_000;
const interfaceTimeout = 90_000;
const panelTimeout = 60_000;
const componentAndStorySeparator = "--";
const playFunctionTag = "play-fn";
const previewFrame = "#storybook-preview-iframe";
const storyRoot = "#storybook-root";
const idleCallbacks = ["requestIdleCallback", "cancelIdleCallback"];
const storyWithATextArg = "button--default";
const textArg = "children";
const typedArg = "Saved again";
const selectedProp = "variant";
const configuratorStory = "button--configurator";
const switchedArg = "autoContrast";
const docsEntry = "docs";
const docsOfTheConfigurator = "button--docs";
const pagesWithoutDocs = ["common-props"];
const axeSource = join(import.meta.dirname, "../../../node_modules/axe-core/axe.min.js");
const schemes = ["light", "dark"] as const;
const selectAll = process.platform === "darwin" ? "Meta" : "Control";
const typedAfterEmptying = "Go";
const interfaceViewport = { width: 1400, height: 900 };
const wideScreen = { width: 1440, height: 1000 };
const narrowScreen = { width: 600 };
const layoutTimeout = 300_000;
let docs: StoryIndexEntry[] = [];

const telemetry = collectTelemetry();
const site = serveDirectory(staticStorybookDirectory);
let build: { exitCode: number | null; output: string } = { exitCode: null, output: "" };
let stories: StoryIndexEntry[] = [];

function builtEntries(type: string): StoryIndexEntry[] {
  const index = JSON.parse(readFileSync(join(staticStorybookDirectory, "index.json"), "utf8")) as {
    entries: Record<string, StoryIndexEntry>;
  };
  return Object.values(index.entries).filter((entry) => entry.type === type);
}

function builtStories(): StoryIndexEntry[] {
  return builtEntries("story");
}

function componentIdOf({ id }: StoryIndexEntry): string {
  return id.slice(0, id.indexOf(componentAndStorySeparator));
}

async function panelText(page: Page): Promise<string> {
  return (await page.getByRole("tabpanel").allInnerTexts()).join("\n");
}

beforeAll(async () => {
  build = await runVp(
    join(import.meta.dirname, ".."),
    ["run", staticBuildScript],
    { [telemetryUrlVariable]: telemetry.url },
    buildTimeout,
  );
  stories = build.exitCode === 0 ? builtStories() : [];
  docs = build.exitCode === 0 ? builtEntries(docsEntry) : [];
}, buildTimeout + childRunMargin);

test("the scripts of the Storybook package are the ones this test runs under the telemetry collector", () => {
  expect(Object.keys(manifestAt(storybookAppManifest).scripts ?? {})).toEqual(
    scriptsRunUnderTheCollector,
  );
});

test(
  "the static build succeeds and sends no Storybook telemetry",
  { tags: ["rule:static-build-broken-story-run"] },
  () => {
    expect(build.exitCode, build.output).toBe(0);
    expect(stories.length).toBeGreaterThan(0);
    expect(telemetry.received()).toEqual([]);
  },
);

test(
  "every component of the story index has a docs page, and only the shared props' stories have none",
  { tags: ["rule:public-prop-component-library"] },
  () => {
    const components = [...new Set(stories.map(componentIdOf))].filter(
      (component) => !pagesWithoutDocs.includes(component),
    );

    expect(components.length).toBeGreaterThan(0);
    expect(new Set(docs.map(componentIdOf))).toEqual(new Set(components));
  },
);

type AxeOnThePage = {
  axe: {
    configure: (spec: { rules: object[] }) => void;
    run: (
      context: Document,
      options: object,
    ) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }>;
  };
};

type InterfaceSetup = { name: string; withoutIdleCallbacks: boolean };

function removeIdleCallbacks(names: readonly string[]): void {
  for (const name of names) {
    Reflect.deleteProperty(Window.prototype, name);
    Reflect.deleteProperty(window, name);
  }
}

function checkTheInterface(
  browser: () => Browser,
  { name, withoutIdleCallbacks }: InterfaceSetup,
): void {
  describe(name, () => {
    let page: Page;
    const consoleErrors: string[] = [];

    beforeAll(async () => {
      const context = await browser().newContext({ viewport: interfaceViewport });
      if (withoutIdleCallbacks) await context.addInitScript(removeIdleCallbacks, idleCallbacks);
      page = await context.newPage();
      page.on("console", (message) => {
        if (message.type() === "error") consoleErrors.push(message.text());
      });
      page.on("pageerror", (error) => consoleErrors.push(String(error)));
      await page.goto(site.url, { waitUntil: "load" });
    }, interfaceTimeout);

    afterAll(async () => {
      await page.context().close();
    });

    test(
      "the sidebar lists every component the story index holds",
      async () => {
        const components = [...new Set(stories.map(componentIdOf))];
        await page.locator(`[data-item-id="${components[0]}"]`).waitFor();
        const listed = await page
          .locator('[data-nodetype="component"]')
          .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-item-id")));

        expect(new Set(listed)).toEqual(new Set(components));
      },
      interfaceTimeout,
    );

    test(
      "a story picked in the sidebar renders in the preview, and its play function passes in the interactions panel",
      { tags: ["rule:scripts-storybook-app-ones"], timeout: interfaceTimeout },
      async () => {
        const story = stories.find(({ tags = [] }) => tags.includes(playFunctionTag));
        if (story === undefined) throw new Error("No story in the index has a play function.");
        await page.locator(`[data-item-id="${componentIdOf(story)}"]`).click();
        await page.locator(`[data-item-id="${story.id}"]`).click();

        await expect
          .poll(() => new URL(page.url()).searchParams.get("path"))
          .toBe(`/story/${story.id}`);
        await expect
          .poll(() => page.frameLocator(previewFrame).locator(storyRoot).innerHTML(), {
            timeout: panelTimeout,
          })
          .not.toBe("");
        await page.getByRole("tab", { name: /interactions/i }).click();
        await expect
          .poll(() => panelText(page), { timeout: panelTimeout })
          .toMatch(/pass[\s\S]*interaction steps/i);
      },
    );

    test(
      "the accessibility panel opens and reports no violation of the story picked in the sidebar",
      async () => {
        await page.getByRole("tab", { name: /accessibility/i }).click();

        await expect
          .poll(() => panelText(page), { timeout: panelTimeout })
          .toMatch(/violations\s*0[\s\S]*passes\s*[1-9]/i);
      },
      interfaceTimeout,
    );

    test(
      "a story's text arg changed through the controls panel reaches the preview",
      async () => {
        await page.goto(`${site.url}?path=/story/${storyWithATextArg}`, { waitUntil: "load" });
        await page.getByRole("tab", { name: /controls/i }).click();
        const control = page.locator(`#control-${textArg}`);
        await control.fill("");
        await control.pressSequentially(typedArg);

        await expect
          .poll(() => page.frameLocator(previewFrame).locator(storyRoot).innerText(), {
            timeout: panelTimeout,
          })
          .toBe(typedArg);
      },
      interfaceTimeout,
    );

    test(
      "a select the type checker gives a prop of the story's component, in the controls panel, reaches the preview",
      async () => {
        const story = stories.find(({ id }) => id === storyWithATextArg);
        const prop = libraryComponentProps()[story?.title ?? ""]?.find(
          ({ name }) => name === selectedProp,
        );
        if (prop?.control.type !== "select") {
          throw new Error(`${storyWithATextArg}: its component gives ${selectedProp} no select.`);
        }
        const chosen = String(prop.control.options.at(-1));
        await page.goto(`${site.url}?path=/story/${storyWithATextArg}`, { waitUntil: "load" });
        await page.getByRole("tab", { name: /controls/i }).click();
        await page.locator(`#control-${selectedProp}`).selectOption(chosen);

        await expect
          .poll(
            () =>
              page
                .frameLocator(previewFrame)
                .locator(`${storyRoot} > *`)
                .first()
                .getAttribute(variantAttribute),
            { timeout: panelTimeout },
          )
          .toBe(chosen);
      },
      interfaceTimeout,
    );

    test(
      "a control changed in the configurator's canvas changes the Controls panel, and a control changed in the panel changes the configurator's preview, code and field, one state",
      { tags: ["rule:component-story-index-shared"], timeout: interfaceTimeout },
      async () => {
        await page.goto(`${site.url}?path=/story/${configuratorStory}`, {
          waitUntil: "networkidle",
        });
        await page.getByRole("tab", { name: /controls/i }).click();
        const canvas = page.frameLocator(previewFrame);
        const code = canvas.getByRole("region", { name: "Code" }).locator("pre");
        await canvas.getByRole("switch", { name: switchedArg, exact: true }).click();

        await expect
          .poll(() => page.locator(`#control-${switchedArg}`).isChecked(), {
            timeout: panelTimeout,
          })
          .toBe(true);
        await expect.poll(() => code.innerText(), { timeout: panelTimeout }).toContain(switchedArg);

        const control = page.locator(`#control-${textArg}`);
        await control.fill("");
        await control.pressSequentially(typedArg);

        await expect
          .poll(() => canvas.getByRole("group", { name: "Preview", exact: true }).innerText(), {
            timeout: panelTimeout,
          })
          .toBe(typedArg);
        await expect
          .poll(() => code.innerText(), { timeout: panelTimeout })
          .toContain(`>${typedArg}</Button>`);
        await expect
          .poll(() => canvas.getByRole("textbox", { name: textArg, exact: true }).inputValue(), {
            timeout: panelTimeout,
          })
          .toBe(typedArg);

        const field = canvas.getByRole("textbox", { name: textArg, exact: true });
        await field.click();
        await field.press(`${selectAll}+a`);
        await field.press("Backspace");
        await expect
          .poll(() => code.innerText(), { timeout: panelTimeout })
          .toContain("<Button autoContrast />");
        await expect
          .poll(() => page.locator(`#control-${textArg}`).inputValue(), { timeout: panelTimeout })
          .toBe("");
        await field.pressSequentially(typedAfterEmptying);
        await expect
          .poll(() => code.innerText(), { timeout: panelTimeout })
          .toContain(`>${typedAfterEmptying}</Button>`);

        await page.goto(`${site.url}?path=/story/grid--configurator`, {
          waitUntil: "networkidle",
        });
        const gridCode = canvas.getByRole("region", { name: "Code" }).locator("pre");
        const gap = canvas.getByRole("slider", { name: "gap", exact: true });
        await gap.waitFor({ timeout: panelTimeout });
        expect(await gap.getAttribute("aria-valuetext")).toBe("md");
        expect(await canvas.getByRole("region", { name: "Code" }).innerText()).toContain(
          "0 changed",
        );
        expect(await canvas.getByRole("button", { name: "Reset", exact: true }).isDisabled()).toBe(
          true,
        );
        await gap.focus();
        await gap.press("Home");
        await expect
          .poll(() => gap.getAttribute("aria-valuetext"), { timeout: panelTimeout })
          .toBe("default");
        await expect
          .poll(() => gridCode.innerText(), { timeout: panelTimeout })
          .not.toContain("gap=");
        await canvas.getByRole("button", { name: "Reset", exact: true }).click();
        await expect
          .poll(() => gap.getAttribute("aria-valuetext"), { timeout: panelTimeout })
          .toBe("md");
        await expect
          .poll(() => canvas.getByRole("region", { name: "Code" }).innerText(), {
            timeout: panelTimeout,
          })
          .toContain("0 changed");
      },
    );

    test(
      "on a component's docs page, which shows its configurator and no other story, a control changed in the configurator changes its preview and its code",
      { tags: ["rule:story-file-component-opens"], timeout: interfaceTimeout },
      async () => {
        await page.goto(`${site.url}?path=/docs/${docsOfTheConfigurator}`, {
          waitUntil: "networkidle",
        });
        const frame = page.frameLocator(previewFrame);
        const configurator = frame.getByRole("region", { name: "Button configurator" });
        await configurator.waitFor({ timeout: panelTimeout });
        await configurator.getByRole("switch", { name: switchedArg, exact: true }).click();

        await expect
          .poll(() => configurator.getByRole("region", { name: "Code" }).innerText(), {
            timeout: panelTimeout,
          })
          .toContain(switchedArg);
        await expect
          .poll(
            () =>
              configurator
                .getByRole("group", { name: "Preview", exact: true })
                .getByRole("button")
                .getAttribute("class"),
            { timeout: panelTimeout },
          )
          .toContain("solixc-auto");
        expect(await frame.locator("#stories").count()).toBe(0);
        expect(
          await frame.getByRole("button", { name: /copy|show code/i }).allInnerTexts(),
        ).toEqual(["Copy code"]);
      },
    );

    test.each(schemes)(
      "axe finds no violation of WCAG 2 A or AA on a component's docs page in the %s scheme",
      async (scheme) => {
        await page.emulateMedia({ colorScheme: scheme });
        await page.goto(`${site.url}?path=/docs/${docsOfTheConfigurator}`, {
          waitUntil: "networkidle",
        });
        const frame = await (await page.locator(previewFrame).elementHandle())?.contentFrame();
        if (frame === null || frame === undefined) {
          throw new Error("The docs page has no preview frame.");
        }
        await frame.getByRole("region", { name: "Button configurator" }).waitFor({
          timeout: panelTimeout,
        });
        await frame.evaluate((chosen) => {
          document.documentElement.setAttribute("data-color-scheme", chosen);
        }, scheme);
        await frame.addScriptTag({ path: axeSource });
        const violations = await frame.evaluate(
          async ([tags, colorContrast]) => {
            const { axe } = window as unknown as AxeOnThePage;
            axe.configure({ rules: [colorContrast] });
            const results = await axe.run(document, { runOnly: { type: "tag", values: tags } });
            return results.violations.map(
              ({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
            );
          },
          [wcag2AAndAATags, colorContrastRule] as const,
        );
        await page.emulateMedia({ colorScheme: null });

        expect(violations).toEqual([]);
      },
      interfaceTimeout,
    );

    test(
      "on every component's docs page at 1440 by 1000, the code's first line shows in the first screen beside the preview, and at 600 wide the page scrolls no sideways and clips no props panel",
      async () => {
        const problems: string[] = [];
        try {
          for (const { id } of docs) {
            await page.setViewportSize({ width: wideScreen.width, height: wideScreen.height });
            await page.goto(`${site.url}?path=/docs/${id}`, { waitUntil: "networkidle" });
            const frame = page.frameLocator(previewFrame);
            const code = frame.getByRole("region", { name: "Code" }).locator("pre");
            await code.waitFor({ timeout: panelTimeout });
            const box = await code.boundingBox();
            const codeStyle = await code.evaluate((pre) => {
              const computed = getComputedStyle(pre);
              return {
                lineHeight: parseFloat(computed.lineHeight),
                whiteSpace: computed.whiteSpace,
                overflowX: computed.overflowX,
              };
            });
            if (
              box === null ||
              !Number.isFinite(codeStyle.lineHeight) ||
              box.y + codeStyle.lineHeight > wideScreen.height
            ) {
              problems.push(
                `${id}: the code starts at ${box?.y} px (lineHeight ${codeStyle.lineHeight}), below the first screen`,
              );
            }
            if (codeStyle.whiteSpace !== "pre" || codeStyle.overflowX !== "auto") {
              problems.push(
                `${id}: code pre uses whiteSpace=${codeStyle.whiteSpace} overflowX=${codeStyle.overflowX}`,
              );
            }
            await page.setViewportSize({ width: narrowScreen.width, height: wideScreen.height });
            const sideways = await frame
              .locator("html")
              .evaluate((root) => root.scrollWidth - root.clientWidth);
            if (sideways > 0) {
              problems.push(
                `${id}: at ${narrowScreen.width} px the page scrolls ${sideways} px sideways`,
              );
            }
            const clipped = await frame
              .locator('section[aria-label$=" configurator"]')
              .evaluate((section) => {
                const sectionRight = section.getBoundingClientRect().right;
                const propsPanel = section.querySelector('section[aria-label="Props"]');
                if (propsPanel === null) return ["missing Props section"];
                const issues: string[] = [];
                const panelRight = propsPanel.getBoundingClientRect().right;
                if (panelRight > sectionRight + 1) {
                  issues.push(`Props right ${panelRight.toFixed(1)} > ${sectionRight.toFixed(1)}`);
                }
                for (const field of propsPanel.querySelectorAll(
                  "select, input[type=text], input[type=range]",
                )) {
                  const rect = field.getBoundingClientRect();
                  if (rect.width > 0 && rect.right > sectionRight + 1) {
                    issues.push(
                      `${field.tagName.toLowerCase()} right ${rect.right.toFixed(1)} > ${sectionRight.toFixed(1)}`,
                    );
                  }
                }
                return issues;
              });
            for (const issue of clipped) {
              problems.push(`${id}: at ${narrowScreen.width} px ${issue}`);
            }
          }
        } finally {
          await page.setViewportSize(interfaceViewport);
        }

        expect(docs.length).toBeGreaterThan(0);
        expect(problems).toEqual([]);
      },
      layoutTimeout,
    );

    test("the interface has requestIdleCallback and cancelIdleCallback", async () => {
      expect(
        await page.evaluate(
          (names) => names.map((name) => typeof Reflect.get(window, name)),
          idleCallbacks,
        ),
      ).toEqual(idleCallbacks.map(() => "function"));
    });

    test("the interface reports no console error", () => {
      expect(consoleErrors).toEqual([]);
    });
  });
}

inEveryEngine((browser) => {
  checkTheInterface(browser, {
    name: "Storybook's own interface, built",
    withoutIdleCallbacks: false,
  });
  checkTheInterface(browser, {
    name: "Storybook's own interface, built, opened where the engine has no idle callbacks",
    withoutIdleCallbacks: true,
  });
});

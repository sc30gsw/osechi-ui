import { describe, type Browser } from "@e2e-dev/web";
import { type App, expect } from "e2e";
import type { StoryIndexEntry } from "storybook/internal/types";
import { libraryComponentProps } from "../../../scripts/component-props.ts";
import { variantAttribute } from "../../../packages/core/src/color-table.ts";
import { wcag2AAndAATags } from "../../../tests/support/browser-gates.ts";
import { ruleReadFromDisk } from "../../../tests/support/contrast-rule-on-disk.ts";
import {
  interfaceTest as test,
  openInterface,
  panelText,
  panelTimeout,
  previewFrame,
  showDocs,
  storyRoot,
} from "#/tests/support/e2e-storybook.ts";

const componentAndStorySeparator = "--";
const playFunctionTag = "play-fn";
const storyWithATextArg = "button--default";
const textArg = "children";
const typedArg = "Saved again";
const typedInThePanel = "Undo";
const namingArg = "value";
const componentsThatDrawNoValue = ["ComboboxOption", "CopyButton", "MenuRadioItem"];
const typedNamingArg = "elsewhere";
const typedInTheFormOfTheFirst: readonly (readonly [form: RegExp, typed: string])[] = [
  [/^\d{4}-\d{2}-\d{2}$/, "2031-07-09"],
  [/^\d{2}:\d{2}$/, "21:45"],
];
const selectedProp = "variant";
const configuratorStory = "button--configurator";
const switchedArg = "fullWidth";
const docsOfTheConfigurator = "button--docs";
const typedAfterEmptying = "Go";
const selectAll = process.platform === "darwin" ? "Meta" : "Control";
const schemes = ["light", "dark"] as const;
const wideScreen = { width: 1440, height: 1000 };
const narrowScreen = { width: 600 };
const layoutTimeout = 300_000;
const pagesInOneTab = 10;

const docsPagesWalkedTogether = Object.keys(libraryComponentProps()).reduce<string[][]>(
  (groups, component, index) =>
    index % pagesInOneTab === 0
      ? [...groups, [component]]
      : [...groups.slice(0, -1), [...(groups.at(-1) ?? []), component]],
  [],
);

function componentIdOf({ id }: StoryIndexEntry): string {
  return id.slice(0, id.indexOf(componentAndStorySeparator));
}

function configuratorIdOf(docs: StoryIndexEntry): string {
  return `${componentIdOf(docs)}${componentAndStorySeparator}configurator`;
}

const interfaceModes = [
  { name: "Storybook's own interface, built", withoutIdleCallbacks: false },
  {
    name: "Storybook's own interface, built, opened where the engine has no idle callbacks",
    withoutIdleCallbacks: true,
  },
] as const;

function storybookPath(path: string): string {
  return `/?path=${path}`;
}

function previewHtml(): string {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement)) return "";
  return frame.contentDocument?.querySelector("#storybook-root")?.innerHTML ?? "";
}

function setFrameColorScheme(chosen: string): null {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement)) throw new Error("The docs page has no preview frame.");
  frame.contentDocument?.documentElement.setAttribute("data-osechi-color-scheme", chosen);
  return null;
}

function previewShows(): "the story" | "the error page" | "neither" {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement)) return "neither";
  const shown = frame.contentDocument?.body.classList;
  if (shown?.contains("sb-show-errordisplay")) return "the error page";
  return shown?.contains("sb-show-main") ? "the story" : "neither";
}

function anotherValueFor(first: string): string {
  return typedInTheFormOfTheFirst.find(([form]) => form.test(first))?.[1] ?? typedNamingArg;
}

function storiesNamedByARequiredText(stories: readonly StoryIndexEntry[]): StoryIndexEntry[] {
  return Object.entries(libraryComponentProps()).flatMap(([component, props]) => {
    const prop = props.find(({ name }) => name === namingArg);
    if (prop?.required !== true || prop.control.type !== "text") return [];
    const story = stories.find(
      ({ id, title }) => title === component && !id.endsWith("--configurator"),
    );
    if (story === undefined) throw new Error(`${component} has no story but its configurator.`);
    return [story];
  });
}

type AxeOnThePage = {
  axe: {
    configure: (spec: { rules: object[] }) => void;
    run: (
      context: Document,
      options: object,
    ) => Promise<{ violations: { id: string; nodes: { target: string[] }[] }[] }>;
  };
};

async function axeViolationsInTheFrame(
  args: readonly [readonly string[], { readonly id: string; readonly selector: string }],
): Promise<string[]> {
  const [tags, colorContrast] = args;
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement) || frame.contentDocument === null) {
    throw new Error("The docs page has no preview frame.");
  }
  const { axe } = frame.contentWindow as unknown as AxeOnThePage;
  const leftOut = "data-left-out-of-contrast";
  for (const element of frame.contentDocument.querySelectorAll("*")) {
    element.toggleAttribute(leftOut, !element.matches(colorContrast.selector));
  }
  axe.configure({ rules: [{ id: colorContrast.id, selector: `*:not([${leftOut}])` }] });
  const results = await axe.run(frame.contentDocument, {
    runOnly: { type: "tag", values: tags },
  });
  return results.violations.map(
    ({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
  );
}

function frameCodeStyle(): { lineHeight: number; whiteSpace: string; overflowX: string } {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement)) throw new Error("The docs page has no preview frame.");
  const pre = frame.contentDocument?.querySelector('section[aria-label="Code"] pre');
  if (pre === null || pre === undefined) throw new Error("The docs page has no code block.");
  const computed = getComputedStyle(pre);
  return {
    lineHeight: parseFloat(computed.lineHeight),
    whiteSpace: computed.whiteSpace,
    overflowX: computed.overflowX,
  };
}

function narrowLayoutProblems(): { sideways: number; clipped: string[] } {
  const frame = document.querySelector("#storybook-preview-iframe");
  if (!(frame instanceof HTMLIFrameElement) || frame.contentDocument === null) {
    throw new Error("The docs page has no preview frame.");
  }
  const root = frame.contentDocument.documentElement;
  const propsPanel = frame.contentDocument.querySelector('section[aria-label="Props"]');
  const section = propsPanel?.parentElement?.closest("section");
  if (section === null || section === undefined || propsPanel === null) {
    return { sideways: 0, clipped: ["missing Props section"] };
  }
  const sectionRight = section.getBoundingClientRect().right;
  const clipped: string[] = [];
  const panelRight = propsPanel.getBoundingClientRect().right;
  if (panelRight > sectionRight + 1) {
    clipped.push(`Props right ${panelRight.toFixed(1)} > ${sectionRight.toFixed(1)}`);
  }
  for (const field of propsPanel.querySelectorAll("select, input[type=text], input[type=range]")) {
    const rect = field.getBoundingClientRect();
    if (rect.width > 0 && rect.right > sectionRight + 1) {
      clipped.push(
        `${field.tagName.toLowerCase()} right ${rect.right.toFixed(1)} > ${sectionRight.toFixed(1)}`,
      );
    }
  }
  return { sideways: root.scrollWidth - root.clientWidth, clipped };
}

function storyWithAPlayFunction(stories: readonly StoryIndexEntry[]): StoryIndexEntry {
  const story = stories.find(({ tags = [] }) => tags.includes(playFunctionTag));
  if (story === undefined) throw new Error("No story in the index has a play function.");
  return story;
}

async function openPlayStory(
  app: App,
  browser: Browser,
  story: StoryIndexEntry,
  withoutIdleCallbacks: boolean,
): Promise<void> {
  const docs = `${componentIdOf(story)}${componentAndStorySeparator}docs`;
  await openInterface(app, browser, { path: storybookPath(`/docs/${docs}`), withoutIdleCallbacks });
  const item = browser.locator(`[data-item-id="${story.id}"]`);
  await item.waitFor({ timeout: panelTimeout });
  await item.click();
  await expect
    .poll(async () => new URL(await browser.url()).searchParams.get("path"))
    .toBe(`/story/${story.id}`);
}

for (const mode of interfaceModes) {
  describe(mode.name, () => {
    test("the sidebar lists every component the story index holds", async ({
      app,
      browser,
      services,
    }) => {
      const components = [...new Set(services.staticStorybook.stories.map(componentIdOf))];
      await openInterface(app, browser, {
        withoutIdleCallbacks: mode.withoutIdleCallbacks,
      });
      await browser.locator(`[data-item-id="${components[0]}"]`).waitFor();
      const differences = async () => {
        const listed = new Set(
          await browser.evaluate(async () => {
            const seen = new Set<string | null>();
            const read = () => {
              for (const node of document.querySelectorAll('[data-nodetype="component"]')) {
                seen.add(node.getAttribute("data-item-id"));
              }
            };
            let scroller = document.querySelector('[data-nodetype="component"]')?.parentElement;
            while (scroller && scroller.scrollHeight <= scroller.clientHeight) {
              scroller = scroller.parentElement;
            }
            read();
            if (!scroller) return [...seen];
            for (let top = 0; top <= scroller.scrollHeight; top += scroller.clientHeight / 2) {
              scroller.scrollTop = top;
              await new Promise((resolve) => setTimeout(resolve, 100));
              read();
            }
            scroller.scrollTop = 0;
            return [...seen];
          }),
        );
        return {
          missing: components
            .filter((component) => !listed.has(component))
            .sort((a, b) => a.localeCompare(b)),
          unexpected: [...listed]
            .filter((id) => !components.includes(String(id)))
            .sort((a, b) => String(a).localeCompare(String(b))),
        };
      };

      await expect
        .poll(differences, { timeout: panelTimeout })
        .toEqual({ missing: [], unexpected: [] });
    });

    test(
      "a story picked in the sidebar renders in the preview, and its play function passes in the interactions panel",
      { tags: ["rule:scripts-storybook-app-ones"], timeout: 90_000 },
      async ({ app, browser, screen, services }) => {
        const story = storyWithAPlayFunction(services.staticStorybook.stories);
        await openPlayStory(app, browser, story, mode.withoutIdleCallbacks);

        await expect
          .poll(() => browser.evaluate(previewHtml), { timeout: panelTimeout })
          .not.toBe("");
        await screen.getByRole("tab", /interactions/i).click();
        await expect
          .poll(() => panelText(browser), { timeout: panelTimeout })
          .toMatch(/pass[\s\S]*interaction steps/i);
      },
    );

    test("the accessibility panel opens and reports no violation of the story picked in the sidebar", async ({
      app,
      browser,
      screen,
      services,
    }) => {
      const story = storyWithAPlayFunction(services.staticStorybook.stories);
      await openPlayStory(app, browser, story, mode.withoutIdleCallbacks);

      await screen.getByRole("tab", /accessibility/i).click();
      await expect
        .poll(() => panelText(browser), { timeout: panelTimeout })
        .toMatch(/violations\s*0[\s\S]*passes\s*[1-9]/i);
    });

    test("a story's text arg changed through the controls panel reaches the preview", async ({
      app,
      browser,
      screen,
    }) => {
      await openInterface(app, browser, {
        path: storybookPath(`/story/${storyWithATextArg}`),
        withoutIdleCallbacks: mode.withoutIdleCallbacks,
      });
      await screen.getByRole("tab", /controls/i).click();
      const control = browser.locator(`#control-${textArg}`);
      await control.fill("");
      await control.pressSequentially(typedArg);

      await expect
        .poll(() => browser.frameLocator(previewFrame).locator(storyRoot).textContent(), {
          timeout: panelTimeout,
        })
        .toBe(typedArg);
    });

    test(
      "a required text arg cleared in the controls panel leaves the story as its first value draws it, and a value typed after that reaches the preview, or changes nothing where the component draws no value",
      { timeout: 180_000 },
      async ({ app, browser, screen, services }) => {
        const stories = storiesNamedByARequiredText(services.staticStorybook.stories);
        expect(stories.length).toBeGreaterThan(0);

        for (const { id, title } of stories) {
          const drawsItsValue = !componentsThatDrawNoValue.includes(title);
          await openInterface(app, browser, {
            path: storybookPath(`/story/${id}`),
            waitUntil: "networkidle",
            withoutIdleCallbacks: mode.withoutIdleCallbacks,
          });
          await screen.getByRole("tab", /controls/i).click();
          const control = browser.locator(`#control-${namingArg}`);
          await control.waitFor({ timeout: panelTimeout });
          const first = await control.inputValue();
          const settled = () =>
            browser.evaluate(async () => {
              await new Promise((resolve) => setTimeout(resolve, 1000));
              return null;
            });
          await settled();
          const drawnFirst = await browser.evaluate(previewHtml);
          expect(drawnFirst.includes(first), `${id} draws its value`).toBe(drawsItsValue);

          await control.fill("");
          await settled();
          expect(await browser.evaluate(previewShows), `${id}, cleared`).toBe("the story");
          expect(await browser.evaluate(previewHtml), `${id}, cleared`).toBe(drawnFirst);

          const typed = anotherValueFor(first);
          await control.pressSequentially(typed);
          if (drawsItsValue) {
            await expect
              .poll(() => browser.evaluate(previewHtml), { timeout: panelTimeout })
              .toContain(typed);
          } else {
            await settled();
            expect(await browser.evaluate(previewHtml), `${id}, typed`).toBe(drawnFirst);
          }
          expect(await browser.evaluate(previewShows), `${id}, typed`).toBe("the story");
        }
      },
    );

    test("a select the type checker gives a prop of the story's component, in the controls panel, reaches the preview", async ({
      app,
      browser,
      screen,
      services,
    }) => {
      const story = services.staticStorybook.stories.find(({ id }) => id === storyWithATextArg);
      const prop = libraryComponentProps()[story?.title ?? ""]?.find(
        ({ name }) => name === selectedProp,
      );
      if (prop?.control.type !== "select") {
        throw new Error(`${storyWithATextArg}: its component gives ${selectedProp} no select.`);
      }
      const chosen = String(prop.control.options.at(-1));
      await openInterface(app, browser, {
        path: storybookPath(`/story/${storyWithATextArg}`),
        withoutIdleCallbacks: mode.withoutIdleCallbacks,
      });
      await screen.getByRole("tab", /controls/i).click();
      await browser.locator(`#control-${selectedProp}`).selectOption(chosen);

      await expect
        .poll(
          () =>
            browser
              .frameLocator(previewFrame)
              .locator(`${storyRoot} > *`)
              .first()
              .getAttribute(variantAttribute),
          { timeout: panelTimeout },
        )
        .toBe(chosen);
    });

    test(
      "a control changed in the configurator's canvas changes the Controls panel, and a control changed in the panel changes the configurator's preview, code and field, one state",
      { tags: ["rule:component-story-index-shared"], timeout: 90_000 },
      async ({ app, browser, screen }) => {
        await openInterface(app, browser, {
          path: storybookPath(`/story/${configuratorStory}`),
          waitUntil: "networkidle",
          withoutIdleCallbacks: mode.withoutIdleCallbacks,
        });
        await screen.getByRole("tab", /controls/i).click();
        const canvas = browser.frameLocator(previewFrame);
        const code = canvas.locator('section[aria-label="Code"] pre');
        await canvas.getByRole("switch", switchedArg, { exact: true }).click();

        await expect
          .poll(() => browser.locator(`#control-${switchedArg}`).isChecked(), {
            timeout: panelTimeout,
          })
          .toBe(true);
        await expect
          .poll(() => code.textContent(), { timeout: panelTimeout })
          .toContain(switchedArg);

        const control = browser.locator(`#control-${textArg}`);
        await control.fill("");
        await control.pressSequentially(typedInThePanel);

        await expect
          .poll(() => canvas.getByRole("group", "Preview", { exact: true }).textContent(), {
            timeout: panelTimeout,
          })
          .toBe(typedInThePanel);
        await expect
          .poll(() => code.textContent(), { timeout: panelTimeout })
          .toContain(`>${typedInThePanel}</Button>`);
        await expect
          .poll(() => canvas.getByRole("textbox", textArg, { exact: true }).inputValue(), {
            timeout: panelTimeout,
          })
          .toBe(typedInThePanel);
      },
    );

    test(
      "a text emptied and typed again in the configurator's canvas reaches its code and the Controls panel",
      { tags: ["rule:component-story-index-shared"], timeout: 90_000 },
      async ({ app, browser, screen }) => {
        await openInterface(app, browser, {
          path: storybookPath(`/story/${configuratorStory}`),
          waitUntil: "networkidle",
          withoutIdleCallbacks: mode.withoutIdleCallbacks,
        });
        await screen.getByRole("tab", /controls/i).click();
        const canvas = browser.frameLocator(previewFrame);
        const code = canvas.locator('section[aria-label="Code"] pre');
        await canvas.getByRole("switch", switchedArg, { exact: true }).click();

        const field = canvas.getByRole("textbox", textArg, { exact: true });
        await field.click();
        await field.press(`${selectAll}+a`);
        await field.press("Backspace");
        await expect
          .poll(() => code.textContent(), { timeout: panelTimeout })
          .toContain("<Button fullWidth />");
        await expect
          .poll(() => browser.locator(`#control-${textArg}`).inputValue(), {
            timeout: panelTimeout,
          })
          .toBe("");
        await field.pressSequentially(typedAfterEmptying);
        await expect
          .poll(() => code.textContent(), { timeout: panelTimeout })
          .toContain(`>${typedAfterEmptying}</Button>`);
      },
    );

    test(
      "a slider moved in the configurator's canvas to the default leaves the code without the prop, and Reset puts the story's value back",
      { tags: ["rule:component-story-index-shared"], timeout: 90_000 },
      async ({ app, browser }) => {
        await openInterface(app, browser, {
          path: storybookPath("/story/grid--configurator"),
          waitUntil: "networkidle",
          withoutIdleCallbacks: mode.withoutIdleCallbacks,
        });
        const canvas = browser.frameLocator(previewFrame);
        const gridCode = canvas.locator('section[aria-label="Code"] pre');
        const gap = canvas.getByRole("slider", "gap", { exact: true });
        await gap.waitFor({ timeout: panelTimeout });
        expect(await gap.getAttribute("aria-valuetext")).toBe("md");
        expect(await canvas.getByRole("region", "Code").textContent()).toContain("0 changed");
        expect(await canvas.getByRole("button", "Reset", { exact: true }).isDisabled()).toBe(true);
        await gap.focus();
        await gap.press("Home");
        await expect
          .poll(() => gap.getAttribute("aria-valuetext"), { timeout: panelTimeout })
          .toBe("default");
        await expect
          .poll(() => gridCode.textContent(), { timeout: panelTimeout })
          .not.toContain("gap=");
        await canvas.getByRole("button", "Reset", { exact: true }).click();
        await expect
          .poll(() => gap.getAttribute("aria-valuetext"), { timeout: panelTimeout })
          .toBe("md");
        await expect
          .poll(() => canvas.getByRole("region", "Code").textContent(), { timeout: panelTimeout })
          .toContain("0 changed");
      },
    );

    test(
      "on a component's docs page, which shows its configurator and no other story, a control changed in the configurator changes its preview and its code",
      { tags: ["rule:story-file-component-opens"], timeout: 90_000 },
      async ({ app, browser }) => {
        await openInterface(app, browser, {
          path: storybookPath(`/docs/${docsOfTheConfigurator}`),
          waitUntil: "networkidle",
          withoutIdleCallbacks: mode.withoutIdleCallbacks,
        });
        const frame = browser.frameLocator(previewFrame);
        const configurator = frame.getByRole("region", "Button configurator");
        await configurator.waitFor({ timeout: panelTimeout });
        await configurator.getByRole("switch", switchedArg, { exact: true }).click();

        await expect
          .poll(() => configurator.getByRole("region", "Code").textContent(), {
            timeout: panelTimeout,
          })
          .toContain(switchedArg);
        await expect
          .poll(
            () =>
              configurator
                .getByRole("group", "Preview", { exact: true })
                .getByRole("button")
                .getAttribute("data-block")
                .then((value) => value !== null),
            { timeout: panelTimeout },
          )
          .toBe(true);
        expect(await frame.locator("#stories").count()).toBe(0);
        expect(await frame.getByRole("button", /copy|show code/i).allTextContents()).toEqual([
          "Copy code",
        ]);
      },
    );

    for (const scheme of schemes) {
      test(`axe finds no violation of WCAG 2 A or AA on a component's docs page in the ${scheme} scheme`, async ({
        app,
        browser,
      }) => {
        await browser.emulateMedia({ colorScheme: scheme });
        await browser.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
        await openInterface(app, browser, {
          path: storybookPath(`/docs/${docsOfTheConfigurator}`),
          waitUntil: "networkidle",
          withoutIdleCallbacks: mode.withoutIdleCallbacks,
        });
        const frame = browser.frameLocator(previewFrame);
        await frame.getByRole("region", "Button configurator").waitFor({ timeout: panelTimeout });
        await browser.evaluate(setFrameColorScheme, scheme);

        const violations = await browser.evaluate(axeViolationsInTheFrame, [
          wcag2AAndAATags,
          ruleReadFromDisk,
        ]);
        await browser.emulateMedia({ colorScheme: "no-preference" });

        expect(violations).toEqual([]);
      });
    }

    for (const components of docsPagesWalkedTogether) {
      test(
        `on the docs pages of ${components.join(", ")} at 1440 by 1000, the code's first line shows in the first screen beside the preview, and at 600 wide the page scrolls no sideways and clips no props panel`,
        { timeout: layoutTimeout },
        async ({ app, browser, services }) => {
          expect(new Set(services.staticStorybook.docs.map(({ title }) => title))).toEqual(
            new Set(docsPagesWalkedTogether.flat()),
          );
          const docs = services.staticStorybook.docs.filter(({ title }) =>
            components.includes(title),
          );
          expect(docs.length).toBeGreaterThan(0);

          const problems: string[] = [];
          await openInterface(app, browser, {
            path: storybookPath(`/story/${storyWithATextArg}`),
            waitUntil: "networkidle",
            withoutIdleCallbacks: mode.withoutIdleCallbacks,
          });
          const frame = browser.frameLocator(previewFrame);
          await frame.locator(storyRoot).getByRole("button").waitFor({ timeout: panelTimeout });
          for (const page of docs) {
            const { id } = page;
            await browser.setViewport(wideScreen);
            await showDocs(browser, id, configuratorIdOf(page));
            const code = frame.locator('section[aria-label="Code"] pre');
            await code.waitFor({ timeout: panelTimeout });
            const box = await code.boundingBox();
            const codeStyle = await browser.evaluate(frameCodeStyle);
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
            await browser.setViewport({ width: narrowScreen.width, height: wideScreen.height });
            const narrow = await browser.evaluate(narrowLayoutProblems);
            if (narrow.sideways > 0) {
              problems.push(
                `${id}: at ${narrowScreen.width} px the page scrolls ${narrow.sideways} px sideways`,
              );
            }
            for (const issue of narrow.clipped) {
              problems.push(`${id}: at ${narrowScreen.width} px ${issue}`);
            }
          }

          expect(problems).toEqual([]);
        },
      );
    }

    test("the interface reports no console error", async ({ app, browser }) => {
      await openInterface(app, browser, { withoutIdleCallbacks: mode.withoutIdleCallbacks });
    });
  });
}

import { type Browser, describe } from "@e2e-dev/web";
import { type App, expect, type Screen } from "e2e";
import { builtStylesheet as libraryStylesheet } from "../../../packages/core/tests/built-library.ts";
import { test } from "#/tests/support/e2e-stylex.ts";

const arrangements: [label: string, libraryLast: boolean][] = [
  ["as the bundle orders them", false],
  ["with the library's stylesheet loaded again after every other", true],
];

type Query = { button: string } | { testId: string };

function appendLibraryStylesheet(css: string): null {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
  return null;
}

function readComputedStyles(
  queries: Record<string, Query>,
): Record<string, Record<string, string>> {
  function textOf(element: Element): string {
    return (element.textContent ?? "").replace(/\s+/g, " ").trim();
  }

  function elementOf(query: Query): Element {
    if ("testId" in query) {
      const element = document.querySelector(`[data-testid="${query.testId}"]`);
      if (element === null) throw new Error(`No element has data-testid ${query.testId}`);
      return element;
    }
    const element = [...document.querySelectorAll("button")].find(
      (each) => textOf(each) === query.button,
    );
    if (element === undefined) throw new Error(`No button matches ${query.button}`);
    return element;
  }

  const styles: Record<string, Record<string, string>> = {};
  for (const [name, query] of Object.entries(queries)) {
    const style = getComputedStyle(elementOf(query));
    styles[name] = {
      backgroundColor: style.backgroundColor,
      color: style.color,
      cursor: style.cursor,
      height: style.height,
    };
  }
  return styles;
}

async function openConsumer(
  app: App,
  browser: Browser,
  screen: Screen,
  libraryLast: boolean,
): Promise<void> {
  if (app.baseUrl === undefined) throw new Error("the StyleX consumer target has no base URL");
  await browser.goto(app.baseUrl, { waitUntil: "networkidle" });
  await screen.getByRole("button", "StyleX class").waitFor();
  if (libraryLast) await browser.evaluate(appendLibraryStylesheet, libraryStylesheet);
}

for (const [arrangement, libraryLast] of arrangements) {
  describe(`with the stylesheets ${arrangement}`, () => {
    test("a consumer's StyleX class passed through class beats the library's background on a component, and nothing else", async ({
      app,
      browser,
      screen,
    }) => {
      await openConsumer(app, browser, screen, libraryLast);
      const styles = await browser.evaluate(readComputedStyles, {
        styled: { button: "StyleX class" },
        libraryDefault: { button: "Library default" },
        classReference: { testId: "class reference" },
      });

      expect(styles.styled.backgroundColor).toBe(styles.classReference.backgroundColor);
      expect(styles.styled.backgroundColor).not.toBe(styles.libraryDefault.backgroundColor);
      expect(styles.styled.color).toBe(styles.libraryDefault.color);
      expect(styles.styled.height).toBe(styles.libraryDefault.height);
    });

    test("a consumer's StyleX class passed through an Accordion's classes.control beats the library's background on that part", async ({
      app,
      browser,
      screen,
    }) => {
      await openConsumer(app, browser, screen, libraryLast);
      const styles = await browser.evaluate(readComputedStyles, {
        styled: { button: "StyleX control" },
        libraryDefault: { button: "Library control" },
        controlReference: { testId: "control reference" },
      });

      expect(styles.styled.backgroundColor).toBe(styles.controlReference.backgroundColor);
      expect(styles.styled.backgroundColor).not.toBe(styles.libraryDefault.backgroundColor);
      expect(styles.styled.cursor).toBe(styles.libraryDefault.cursor);
    });

    test("a part that the app makes from the ui-sdk entry takes the app's StyleX styles and follows its pressed state, on an element and on a Button", async ({
      app,
      browser,
      screen,
    }) => {
      await openConsumer(app, browser, screen, libraryLast);
      const colours = async () => {
        const { star, onButton, pressed } = await browser.evaluate(readComputedStyles, {
          star: { button: "Star" },
          onButton: { button: "Star on Button" },
          pressed: { testId: "star reference" },
        });
        return [star, onButton].map((part) => part.backgroundColor === pressed.backgroundColor);
      };

      expect(await colours()).toEqual([false, false]);
      await screen.getByRole("button", "Star", { exact: true }).click();
      await screen.getByRole("button", "Star on Button", { exact: true }).click();
      await expect.poll(colours).toEqual([true, true]);
    });

    test(
      "a provider whose theme's primaryColor names another palette, scoped to a wrapper by cssVariablesSelector, themes the library's components inside it, as a StyleX block that reads the primary's alias there sees",
      { tags: ["rule:consumer-own-stylex-classes"] },
      async ({ app, browser, screen }) => {
        await openConsumer(app, browser, screen, libraryLast);
        const styles = await browser.evaluate(readComputedStyles, {
          themed: { button: "Themed by primaryColor" },
          libraryDefault: { button: "Library default" },
          themeReference: { testId: "theme reference" },
        });

        expect(styles.themed.backgroundColor).toBe(styles.themeReference.backgroundColor);
        expect(styles.themed.backgroundColor).not.toBe(styles.libraryDefault.backgroundColor);
      },
    );
  });
}

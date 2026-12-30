import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { merged, tablesIn } from "#/spec/collected.ts";
import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";
import {
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

const { Day, NavLink } = library;

beforeAll(linkLibraryStylesheets);

const cases = Object.entries(
  merged(
    tablesIn<TouchCases>(
      "packages/core/tests/touch-screen",
      "Touch",
      import.meta.glob<Readonly<Record<string, TouchCases>>>("./touch-screen/*.tsx", {
        eager: true,
      }),
    ),
  ),
);
const casesOf = (check: "look" | "tap") =>
  cases.filter(([, { checksOnly = check }]) => checksOnly === check);

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

function mounted(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host;
}

test.for(casesOf("look"))(
  "on a touch screen, a %s that keeps :hover after a tap looks as at rest, and it changes while it is pressed",
  async ([, { view, drawn = "button", pressable = "button" }]) => {
    const host = mounted(view);
    const drawnAlone = drawn === pressable ? host.querySelector(drawn)?.outerHTML : undefined;
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${drawnAlone ?? host.innerHTML}`,
      drawn,
      pressable,
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen, a NavLink of size %s takes a press over at least 44 pixels of height",
  async (size) => {
    const host = mounted(() => (
      <NavLink label="Reports" size={size}>
        Nested links
      </NavLink>
    ));
    const { height } = await commands.pressAreaOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML}`,
      "button",
    );

    expect(height).toBeGreaterThanOrEqual(44);
  },
);

test.for(casesOf("tap"))(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, { view, pressable = "button" }]) => {
    const root = mounted(view).querySelector(pressable) as HTMLButtonElement;
    const look = getComputedStyle(root);
    const sheets = Object.values(libraryStylesheets).map(async (url) =>
      (await fetch(url, { headers: { Accept: "text/css" } })).text(),
    );
    const css = (await Promise.all(sheets)).join("\n");

    if (CSS.supports("-webkit-tap-highlight-color", "transparent")) {
      expect(look.getPropertyValue("-webkit-tap-highlight-color")).toBe("rgba(0, 0, 0, 0)");
    }
    expect(look.userSelect).toBe("none");
    expect(
      [...root.classList].flatMap((name) =>
        [`.${name}`, `.${name}:is(button)`].map((of) => `${of}{-webkit-user-select:none}`),
      ),
    ).toSatisfy((rules: string[]) => rules.some((rule) => css.includes(rule)));
  },
);

test("the text of a static day can be selected, by the prefixed property too", async () => {
  const root = mounted(() => <Day date="2026-01-15" static />).firstElementChild as HTMLElement;
  const sheets = Object.values(libraryStylesheets).map(async (url) =>
    (await fetch(url, { headers: { Accept: "text/css" } })).text(),
  );
  const css = (await Promise.all(sheets)).join("\n");

  expect(getComputedStyle(root).userSelect).toBe("auto");
  expect(
    [...root.classList].map((name) => `.${name}[data-static]{-webkit-user-select:auto}`),
  ).toSatisfy((rules: string[]) => rules.some((rule) => css.includes(rule)));
});

import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { merged, tablesIn } from "#/spec/collected.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";
import {
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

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
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML}`,
      drawn,
      pressable,
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test.for(casesOf("tap"))(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, { view }]) => {
    const root = mounted(view).querySelector("button") as HTMLButtonElement;
    const look = getComputedStyle(root);
    const sheets = Object.values(libraryStylesheets).map(async (url) =>
      (await fetch(url, { headers: { Accept: "text/css" } })).text(),
    );
    const css = (await Promise.all(sheets)).join("\n");

    if (CSS.supports("-webkit-tap-highlight-color", "transparent")) {
      expect(look.getPropertyValue("-webkit-tap-highlight-color")).toBe("rgba(0, 0, 0, 0)");
    }
    expect(look.userSelect).toBe("none");
    const rule = new RegExp(
      `\\.(?:${[...root.classList].join("|")})(:is\\([^{}]*\\))?\\{-webkit-user-select:none\\}`,
    );
    const [found, condition = "*"] = rule.exec(css) ?? [];
    expect(found).toBeDefined();
    expect(root.matches(condition)).toBe(true);
  },
);

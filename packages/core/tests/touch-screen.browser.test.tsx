import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { merged, tablesIn } from "#/spec/collected.ts";
import { mounted, pageOf, textOfTheStylesheets } from "#/tests/touch-page.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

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

test.for(casesOf("look"))(
  "on a touch screen, a %s that keeps :hover after a tap looks as at rest, and it changes while it is pressed",
  async ([, { view, drawn = "button", pressable = "button" }]) => {
    const host = mounted(view);
    const drawnAlone = drawn === pressable ? host.querySelector(drawn)?.outerHTML : undefined;
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      pageOf(drawnAlone ?? host.innerHTML),
      drawn,
      pressable,
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test.for(casesOf("tap"))(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, { view, pressable = "button" }]) => {
    const root = mounted(view).querySelector(pressable) as HTMLButtonElement;
    const look = getComputedStyle(root);
    const css = await textOfTheStylesheets();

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

import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import {
  builtLibraries,
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

const {
  Button,
  CalendarHeader,
  CloseButton,
  Day,
  IconButton,
  MiniCalendar,
  PickerControl,
  Toggle,
} = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

type ButtonCase = readonly [name: string, view: () => JSX.Element, selector?: string];

const buttons: readonly ButtonCase[] = [
  ["filled Button", () => <Button>Save</Button>],
  ["default Button", () => <Button variant="default">Save</Button>],
  ["transparent Button", () => <Button variant="transparent">Save</Button>],
  ["filled IconButton", () => <IconButton aria-label="Save">S</IconButton>],
  [
    "transparent IconButton",
    () => (
      <IconButton aria-label="Save" variant="transparent">
        S
      </IconButton>
    ),
  ],
  ["Toggle that is off", () => <Toggle>Bold</Toggle>],
  ["Toggle that is on", () => <Toggle defaultActive>Bold</Toggle>],
  ["subtle CloseButton", () => <CloseButton aria-label="Close" />],
  [
    "arrow of a CalendarHeader",
    () => <CalendarHeader label="March 2026" hasNextLevel={false} withNext={false} />,
  ],
  [
    "label of a CalendarHeader",
    () => <CalendarHeader label="March 2026" withPrevious={false} withNext={false} />,
  ],
  ["arrow of a MiniCalendar", () => <MiniCalendar />, '[data-direction="next"]'],
  [
    "day of a MiniCalendar",
    () => <MiniCalendar date="2026-01-15" numberOfDays={1} />,
    ".osechi-MiniCalendar-day",
  ],
  [
    "selected day of a MiniCalendar",
    () => <MiniCalendar value="2026-01-15" numberOfDays={1} />,
    ".osechi-MiniCalendar-day",
  ],
];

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

test.for(buttons)(
  "on a touch screen, a %s that keeps :hover after a tap looks as at rest, and it changes while it is pressed",
  async ([, view, selector = "button"]) => {
    const host = mounted(view);
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML}`,
      selector,
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test.for([
  ...buttons,
  ["day of a month", () => <Day date="2026-01-15" />],
  ["month in a PickerControl", () => <PickerControl>January</PickerControl>],
] satisfies typeof buttons)(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, view, selector = "button"]) => {
    const root = mounted(view).querySelector(selector) as HTMLButtonElement;
    const look = getComputedStyle(root);
    const sheets = Object.values(libraryStylesheets).map(async (url) =>
      (await fetch(url, { headers: { Accept: "text/css" } })).text(),
    );
    const css = (await Promise.all(sheets)).join("\n");

    if (CSS.supports("-webkit-tap-highlight-color", "transparent")) {
      expect(look.getPropertyValue("-webkit-tap-highlight-color")).toBe("rgba(0, 0, 0, 0)");
    }
    expect(look.userSelect).toBe("none");
    expect([...root.classList].map((name) => `.${name}{-webkit-user-select:none}`)).toSatisfy(
      (rules: string[]) => rules.some((rule) => css.includes(rule)),
    );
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

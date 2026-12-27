import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import {
  builtLibraries,
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

const { Button, CloseButton, IconButton, PickerControl, TimeGrid, TimePicker, Toggle } =
  await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

const buttons: readonly (readonly [name: string, view: () => JSX.Element])[] = [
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
  ["time of a TimeGrid", () => <TimeGrid data={["10:00"]} />],
  ["chosen time of a TimeGrid", () => <TimeGrid data={["10:00"]} defaultValue="10:00" />],
  [
    "preset in the dropdown of a TimePicker",
    () => (
      <TimePicker
        label="Start"
        withDropdown
        popoverProps={{ opened: true, withinPortal: false }}
        presets={["10:00"]}
      />
    ),
  ],
  [
    "chosen preset in the dropdown of a TimePicker",
    () => (
      <TimePicker
        label="Start"
        defaultValue="10:00"
        withDropdown
        popoverProps={{ opened: true, withinPortal: false }}
        presets={["10:00"]}
      />
    ),
  ],
];

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

function mountedButton(view: () => JSX.Element) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  return host.querySelector("button") as HTMLButtonElement;
}

test.for(buttons)(
  "on a touch screen, a %s that keeps :hover after a tap looks as at rest, and it changes while it is pressed",
  async ([, view]) => {
    const button = mountedButton(view);
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      `<!doctype html><style>${stylesOfThePage()}</style>${button.outerHTML}`,
      "button",
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test.for([
  ...buttons,
  ["month in a PickerControl", () => <PickerControl>January</PickerControl>],
] satisfies typeof buttons)(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, view]) => {
    const root = mountedButton(view);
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

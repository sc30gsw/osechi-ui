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
  Burger,
  Button,
  CloseButton,
  Combobox,
  createCombobox,
  Day,
  IconButton,
  PickerControl,
  Switch,
  Toggle,
} = await builtLibraries<LibraryExports>();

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
  ["closed Burger", () => <Burger aria-label="Menu" />],
  ["subtle CloseButton", () => <CloseButton aria-label="Close" />],
];

const pressables: readonly (readonly [
  name: string,
  view: () => JSX.Element,
  drawn: string,
  pressable: string,
])[] = [
  ...buttons.map(([name, view]) => [name, view, "button", "button"] as const),
  ["Switch that is off", () => <Switch label="Wi-Fi" />, ".osechi-Switch-track", "input"],
  [
    "Switch that is on",
    () => <Switch label="Wi-Fi" defaultChecked />,
    ".osechi-Switch-track",
    "input",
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

test.for(pressables)(
  "on a touch screen, a %s that keeps :hover after a tap looks as at rest, and it changes while it is pressed",
  async ([, view, drawn, pressable]) => {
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

test("on a touch screen, a Combobox.Option that keeps :hover after a tap looks as at rest, and it changes while it is pressed", async () => {
  const host = mounted(() => {
    const store = createCombobox({ opened: true });
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.Target>
          <button type="button">Pick</button>
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Fruit">
            <Combobox.Option value="lemon">Lemon</Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  });
  const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
    `<!doctype html><style>${stylesOfThePage()}</style>${host.querySelector('[role="option"]')?.outerHTML}`,
    '[role="option"]',
    '[role="option"]',
  );

  expect(hovered).toEqual({ ...atRest, isHovered: true });
  expect(pressed).not.toEqual(hovered);
});

test.for([
  ...buttons,
  ["day of a month", () => <Day date="2026-01-15" />],
  ["month in a PickerControl", () => <PickerControl>January</PickerControl>],
] satisfies typeof buttons)(
  "a %s has no tap highlight, and its text is not selected, by the prefixed property that Safari reads too",
  async ([, view]) => {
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

import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import {
  builtLibraries,
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

const { Accordion, Button, CloseButton, IconButton, PickerControl, Switch, Tabs, Toggle } =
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
  ...(
    ["default", "outline", "pills", "inset", "pill-compact", "contained", "enclosed"] as const
  ).map(
    (variant) =>
      [
        `${variant} Tabs.Tab that is not selected`,
        () => (
          <Tabs defaultValue="two" variant={variant}>
            <Tabs.List aria-label="Mail">
              <Tabs.Tab value="one">One</Tabs.Tab>
              <Tabs.Tab value="two">Two</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        ),
      ] as const,
  ),
  ...(["default", "contained", "filled", "separated"] as const).map(
    (variant) =>
      [
        `${variant} Accordion.Control that is closed`,
        () => (
          <Accordion variant={variant}>
            <Accordion.Item value="one">
              <Accordion.Control>One</Accordion.Control>
              <Accordion.Panel>Panel</Accordion.Panel>
            </Accordion.Item>
          </Accordion>
        ),
      ] as const,
  ),
];

const button = "button:not([data-selected])";

const pressables: readonly (readonly [
  name: string,
  view: () => JSX.Element,
  drawn: string,
  pressable: string,
])[] = [
  ...buttons.map(([name, view]) => [name, view, button, button] as const),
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

test.for([
  ...buttons,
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

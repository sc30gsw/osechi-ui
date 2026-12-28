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
  Breadcrumbs,
  Burger,
  Button,
  CloseButton,
  Day,
  IconButton,
  Link,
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
  [
    "Link in Breadcrumbs",
    () => (
      <Breadcrumbs>
        <Link href="#home">Home</Link>
      </Breadcrumbs>
    ),
    "a",
    "a",
  ],
  [
    "plain link in Breadcrumbs",
    () => (
      <Breadcrumbs>
        <a href="#home">Home</a>
      </Breadcrumbs>
    ),
    "a",
    "a",
  ],
];

const stylesOfThePage = () =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .map((rule) => rule.cssText)
    .join("\n");

const pageOf = (host: HTMLElement) =>
  `<!doctype html><style>${stylesOfThePage()}</style>${host.innerHTML}`;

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
    const { atRest, hovered, pressed } = await commands.looksOnATouchScreen(
      pageOf(mounted(view)),
      drawn,
      pressable,
    );

    expect(hovered).toEqual({ ...atRest, isHovered: true });
    expect(pressed).not.toEqual(hovered);
  },
);

test("on a touch screen, each link of a wrapped path is at least 44 pixels high and 24 wide, and no other link or separator covers it", async () => {
  const folders = ["Workspace", "Projects", "Design system", "Components", "X", "Navigation"];
  const host = mounted(() => (
    <div style={{ width: "240px" }}>
      <Breadcrumbs>
        {folders.map((folder, index) =>
          index % 2 === 0 ? <Link href="#path">{folder}</Link> : <a href="#path">{folder}</a>,
        )}
      </Breadcrumbs>
    </div>
  ));
  const targets = await commands.targetsOnATouchScreen(pageOf(host), "a");

  expect(targets.map(({ isReached }) => isReached)).toEqual(folders.map(() => true));
  expect(Math.min(...targets.map(({ height }) => height))).toBeGreaterThanOrEqual(44);
  expect(Math.min(...targets.map(({ width }) => width))).toBeGreaterThanOrEqual(24);
});

test("on a touch screen, a drawn button in a path keeps the size it has elsewhere", async () => {
  const button = () => (
    <IconButton aria-label="Home" component="a" href="#home">
      H
    </IconButton>
  );
  const sizeOf = async (view: () => JSX.Element) => {
    const [target] = await commands.targetsOnATouchScreen(pageOf(mounted(view)), "a");
    return [target.width, target.height];
  };

  expect(await sizeOf(() => <Breadcrumbs>{button()}</Breadcrumbs>)).toEqual(await sizeOf(button));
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

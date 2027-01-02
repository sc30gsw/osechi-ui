import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { merged, tablesIn } from "#/spec/collected.ts";
import { library } from "#/tests/font-family.ts";
import { thisPage } from "#/tests/touch-screen/TableOfContents.tsx";
import type { TouchCases } from "#/tests/touch-screen.ts";
import {
  libraryStylesheets,
  linkLibraryStylesheets,
} from "../../../tests/support/built-libraries.ts";

const { ActionBar, AlphaSlider, Day, HueSlider, NavLink, Rating, SegmentedControl, Slider } =
  library;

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

const pageOf = (markup: string) => `<!doctype html><style>${stylesOfThePage()}</style>${markup}`;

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
      pageOf(drawnAlone ?? host.innerHTML),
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
    const { height } = await commands.pressAreaOnATouchScreen(pageOf(host.innerHTML), "button");

    expect(height).toBeGreaterThanOrEqual(44);
  },
);

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen, an ActionBar.CloseButton of size %s takes a press over at least 40 pixels each way",
  async (size) => {
    const host = mounted(() => (
      <ActionBar opened withinPortal={false} transitionProps={{ duration: 0 }}>
        <ActionBar.CloseButton size={size} />
      </ActionBar>
    ));
    const { width, height } = await commands.pressAreaOnATouchScreen(
      pageOf(host.innerHTML),
      "button",
    );

    expect(Math.round(Math.min(width, height))).toBeGreaterThanOrEqual(40);
  },
);

test.for(["xs", "md", "xl"] as const)(
  "on a touch screen, a thin Slider of size %s takes a press over at least 44 pixels of height",
  async (size) => {
    const host = mounted(() => <Slider aria-label="Volume" look="thin" size={size} />);
    const { height } = await commands.pressAreaOnATouchScreen(
      pageOf(host.innerHTML),
      ".osechi-Slider-trackContainer",
    );

    expect(height).toBeGreaterThanOrEqual(44);
  },
);

test("on a touch screen, two thin colour sliders on one another each take a press over at least 44 pixels of height", async () => {
  const host = mounted(() => (
    <>
      <HueSlider aria-label="Hue" value={120} look="thin" size="xs" />
      <AlphaSlider aria-label="Opacity" value={0.5} color="red" look="thin" size="xs" />
    </>
  ));
  for (const slider of ["[data-hue]", "[data-alpha]"]) {
    const { height } = await commands.pressAreaOnATouchScreen(pageOf(host.innerHTML), slider);

    expect(height, slider).toBeGreaterThanOrEqual(44);
  }
});

test("on a touch screen, each star takes a press over 44 pixels of height and 36 of width, ten of them share a narrower page, and stars that only show keep their size", async () => {
  const shown = (props: Parameters<typeof Rating>[0]) =>
    pageOf(mounted(() => <Rating aria-label="Tea" count={10} {...props} />).innerHTML);
  const stars = await commands.targetsOnATouchScreen(shown({}), `input:not([value="0"])`);
  const narrow = await commands.targetsOnATouchScreen(
    `<div style="width: 328px">${shown({})}</div>`,
    `input:not([value="0"])`,
  );
  const read = await commands.targetsOnATouchScreen(
    shown({ readOnly: true, value: 4 }),
    ".osechi-Rating-symbolGroup",
  );

  expect(stars.map(({ width, height }) => [width, height])).toEqual(Array(10).fill([36, 44]));
  expect(stars.every(({ isReached }) => isReached)).toBe(true);
  expect(narrow.reduce((sum, { width }) => sum + width, 0)).toBeCloseTo(328, 0);
  expect(narrow.every(({ isReached }) => isReached)).toBe(true);
  expect(read.map(({ width, height }) => [width, height])).toEqual(Array(10).fill([24, 24]));
});

test("on a touch screen, a SegmentedControl in a row takes a press over its whole height, 40 pixels, and one in a column only where its segments are", async () => {
  const shown = (orientation: "horizontal" | "vertical") =>
    pageOf(
      mounted(() => (
        <SegmentedControl aria-label="View" data={["Day", "Week"]} orientation={orientation} />
      )).innerHTML,
    );
  const row = await commands.targetsOnATouchScreen(shown("horizontal"), "input");
  const column = await commands.targetsOnATouchScreen(shown("vertical"), "input");

  expect(row.map(({ height }) => height)).toEqual([40, 40]);
  expect(column.map(({ height }) => height)).toEqual([32, 32]);
});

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
    const rule = new RegExp(
      `\\.(?:${[...root.classList].join("|")})(:is\\([^{}]*\\))?\\{-webkit-user-select:none\\}`,
    );
    const [found, condition = "*"] = rule.exec(css) ?? [];
    expect(found).toBeDefined();
    expect(root.matches(condition)).toBe(true);
  },
);

const { Breadcrumbs, IconButton, Link } = library;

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
  const targets = await commands.targetsOnATouchScreen(pageOf(host.innerHTML), "a");

  expect(targets.map(({ isReached }) => isReached)).toEqual(folders.map(() => true));
  expect(Math.min(...targets.map(({ height }) => height))).toBeGreaterThanOrEqual(44);
  expect(Math.min(...targets.map(({ width }) => width))).toBeGreaterThanOrEqual(24);
});

test("on a touch screen, the least size of a link in a path follows the theme's scale once", async () => {
  const host = mounted(() => (
    <Breadcrumbs>
      <a href="#path">X</a>
    </Breadcrumbs>
  ));
  const [target] = await commands.targetsOnATouchScreen(
    `${pageOf(host.innerHTML)}<style>:root{--osechi-scale:2!important}</style>`,
    "a",
  );

  expect([target.width, target.height]).toEqual([48, 88]);
});

test("on a touch screen, a drawn button in a path keeps the size it has elsewhere", async () => {
  const button = () => (
    <IconButton aria-label="Home" component="a" href="#home">
      H
    </IconButton>
  );
  const sizeOf = async (view: () => JSX.Element) => {
    const [target] = await commands.targetsOnATouchScreen(pageOf(mounted(view).innerHTML), "a");
    return [target.width, target.height];
  };

  expect(await sizeOf(() => <Breadcrumbs>{button()}</Breadcrumbs>)).toEqual(await sizeOf(button));
});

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

const { TableOfContents } = library;

test.for(["xs", "sm", "md", "lg", "xl"] as const)(
  "on a touch screen, a control of a TableOfContents of size %s is at least 44 pixels high",
  async (size) => {
    const host = mounted(() => <TableOfContents size={size} scrollSpyOptions={thisPage} />);
    const { atRest } = await commands.looksOnATouchScreen(
      pageOf(host.innerHTML),
      "button",
      "button",
    );

    expect(atRest.height).toBeGreaterThanOrEqual(44);
  },
);

test("on a touch screen, a control whose text takes three lines keeps its height in a TableOfContents that scrolls", async () => {
  const lines = { ...thisPage, getValue: () => "A heading of the page that is long" };
  const heightIn = async (mah?: number) => {
    const host = mounted(() => (
      <TableOfContents w={120} mah={mah} style={{ overflow: "auto" }} scrollSpyOptions={lines} />
    ));
    const { atRest } = await commands.looksOnATouchScreen(
      pageOf(host.innerHTML),
      "button",
      "button",
    );
    return atRest.height;
  };

  const whole = await heightIn();
  expect(whole).toBeGreaterThan(60);
  expect(await heightIn(40)).toBe(whole);
});

const { Toolbar } = library;

test.for(
  (["horizontal", "vertical"] as const).flatMap((orientation) =>
    (["xs", "sm", "md", "lg", "xl"] as const).map((size) => [orientation, size] as const),
  ),
)(
  "on a touch screen, each toggle of a %s Toolbar of size %s is at least 40 pixels high and wide",
  async ([orientation, size]) => {
    const host = mounted(() => (
      <Toolbar aria-label="Text" orientation={orientation} size={size}>
        <Toolbar.Toggle>B</Toolbar.Toggle>
        <Toolbar.ToggleGroup type="single">
          <Toolbar.ToggleItem value="left">L</Toolbar.ToggleItem>
          <Toolbar.ToggleItem value="right">R</Toolbar.ToggleItem>
        </Toolbar.ToggleGroup>
      </Toolbar>
    ));
    const targets = await commands.targetsOnATouchScreen(pageOf(host.innerHTML), "button");

    expect(targets.map(({ isReached }) => isReached)).toEqual([true, true, true]);
    expect(Math.min(...targets.map(({ height }) => height))).toBeGreaterThanOrEqual(40);
    expect(Math.min(...targets.map(({ width }) => width))).toBeGreaterThanOrEqual(40);
  },
);

const { Button, Notification } = library;

const actions = [
  ["Button of size xs", () => <Button size="xs">Undo</Button>],
  ["Button of size compact-xs", () => <Button size="compact-xs">Undo</Button>],
  [
    "link drawn as a Button",
    () => (
      <Button component="a" href="#order">
        Undo
      </Button>
    ),
  ],
  ["IconButton of size xs", () => <IconButton size="xs" aria-label="Undo" />],
] as const;

test.for(actions)(
  "on a touch screen, a %s takes a press over at least 40 pixels each way in the action of a Notification, and only over itself elsewhere",
  async ([, draw]) => {
    const host = mounted(() => (
      <>
        <Notification title="Conversation deleted" action={draw()}>
          It is gone from every device.
        </Notification>
        <p>{draw()}</p>
      </>
    ));
    const areaOf = (selector: string) =>
      commands.pressAreaOnATouchScreen(pageOf(host.innerHTML), selector);
    const inTheAction = await areaOf(".osechi-Notification-action > *");

    expect(inTheAction.width).toBeGreaterThanOrEqual(40);
    expect(inTheAction.height).toBeGreaterThanOrEqual(40);
    expect(inTheAction.width).toBeLessThan(80);
    expect(inTheAction.height).toBeLessThan(48);
    const elsewhere = host.querySelector("p > *")?.getBoundingClientRect().height;
    expect((await areaOf("p > *")).height).toBeCloseTo(elsewhere ?? 0, 0);
  },
);

test("on a touch screen, two small buttons in the action of a Notification share the room between them", async () => {
  const host = mounted(() => (
    <Notification
      title="Conversation deleted"
      action={[
        <IconButton size="xs" aria-label="Undo" />,
        <IconButton size="xs" aria-label="Show" />,
      ]}
    />
  ));
  for (const name of ["Undo", "Show"]) {
    const { width } = await commands.pressAreaOnATouchScreen(
      pageOf(host.innerHTML),
      `[aria-label="${name}"]`,
    );
    expect(width, name).toBeGreaterThanOrEqual(36);
  }
});

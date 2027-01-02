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

const { AlphaSlider, Day, HueSlider, NavLink, Rating, SegmentedControl, Slider } = library;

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

type BreadcrumbsProps = Parameters<typeof Breadcrumbs>[0];

type Place = { readonly dir?: "ltr" | "rtl"; readonly width?: number };

async function collapsedPath(given: BreadcrumbsProps, { dir = "ltr", width = 150 }: Place = {}) {
  const host = mounted(() => (
    <div dir={dir} style={{ width: `${width}px` }}>
      <Breadcrumbs collapse {...given}>
        <Link href="#path">Workspace</Link>
        <Link href="#path">Projects</Link>
        <Link href="#path">Data</Link>
      </Breadcrumbs>
    </div>
  ));
  await expect.poll(() => host.querySelector("button")).not.toBeNull();
  for (const link of host.querySelectorAll("a")) {
    if (link.getClientRects().length === 0) link.dataset.hidden = "";
  }
  return `${pageOf(host.innerHTML)}<style>body{margin:0}</style>`;
}

const givenToAPath: Readonly<Record<string, BreadcrumbsProps>> = {
  "with the look of the library": {},
  "with a separator as narrow as it can be": { separator: ".", separatorMargin: 0 },
  "with a button without the library's look": { overflowButtonProps: { unstyled: true } },
};

test.each(
  (["start", "end"] as const).flatMap((collapseFrom) =>
    Object.entries(givenToAPath).map(([name, given]) => ({ collapseFrom, name, given })),
  ),
)(
  "on a touch screen, a path collapsed from its $collapseFrom $name takes a press on all of each link",
  async ({ collapseFrom, given }) => {
    const targets = await commands.targetsOnATouchScreen(
      await collapsedPath({ collapseFrom, ...given }),
      "button, a:not([data-hidden])",
    );

    expect(targets.length).toBeGreaterThan(1);
    expect(targets.map(({ isReached }) => isReached)).toEqual(targets.map(() => true));
  },
);

test.each(
  (["start", "end"] as const).flatMap((collapseFrom) =>
    (["ltr", "rtl"] as const).flatMap((dir) => [
      { collapseFrom, dir, width: 150, fit: "some links fit" },
      { collapseFrom, dir, width: 50, fit: "no link fits" },
    ]),
  ),
)(
  "on a touch screen, the button of a path collapsed from its $collapseFrom in $dir keeps its size where $fit, and an area of 44 pixels takes its press",
  async ({ collapseFrom, dir, width }) => {
    const [button] = await commands.targetsOnATouchScreen(
      await collapsedPath({ collapseFrom }, { dir, width }),
      "button",
    );

    expect([button?.width, button?.height]).toEqual([24, 16]);
    expect(Math.abs((button?.reach.width ?? 0) - 44)).toBeLessThanOrEqual(1);
    expect(Math.abs((button?.reach.height ?? 0) - 44)).toBeLessThanOrEqual(1);
  },
);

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

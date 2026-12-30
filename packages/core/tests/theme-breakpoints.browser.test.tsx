import { createComponent, render } from "@solidjs/web";
import { type Component, createSignal, flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("style");
const importedIntoALayer = `@layer theme, base, components, utilities;@import "${new URL("../dist/styles.css", import.meta.url).href}" layer(components);`;

beforeAll(async () => {
  stylesheet.textContent = importedIntoALayer;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

type ProviderProps = Parameters<typeof Library.OsechiProvider>[0];

const wide = { md: "0em" } as const;

function mounted(props: () => ProviderProps) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => createComponent(library.OsechiProvider, props()), host);
  return {
    host,
    stylesOfBreakpoints: () =>
      host.querySelectorAll('style[data-osechi-rules="breakpoints"]').length,
    paddingOf: (name: string) => {
      const box = host.querySelector(`[data-name="${name}"]`);
      return box === null ? undefined : getComputedStyle(box).paddingTop;
    },
    displayOf: (name: string) => {
      const box = host.querySelector(`[data-name="${name}"]`);
      return box === null ? undefined : getComputedStyle(box).display;
    },
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

function box(name: string, props: Record<string, unknown>, children?: () => unknown) {
  return createComponent(library.Box, {
    "data-name": name,
    ...props,
    get children() {
      return children?.();
    },
  } as Parameters<typeof Library.Box>[0]);
}

test("under a theme's breakpoints a style prop's value stays off the elements inside it", () => {
  using live = mounted(() => ({
    theme: { breakpoints: wide },
    get children() {
      return box("outer", { p: { base: 1, md: "20px" } }, () => [
        box("unset", { p: { base: 1, md: "unset" } }),
        box("malformed", { p: { md: "8px)" } }),
      ]);
    },
  }));

  expect([live.paddingOf("outer"), live.paddingOf("unset"), live.paddingOf("malformed")]).toEqual([
    "20px",
    "0px",
    "0px",
  ]);
});

test("a hidden element, lightHidden and darkHidden beat a display under a theme's breakpoints, with the stylesheet in a layer of the app", () => {
  using live = mounted(() => ({
    theme: { breakpoints: wide },
    get children() {
      return [
        box("shown", { display: "flex" }),
        box("hidden", { display: "flex", hidden: true }),
        box("lightHidden", { display: "flex", lightHidden: true }),
        box("darkHidden", { display: "flex", darkHidden: true }),
        box("both", { display: "flex", lightHidden: true, darkHidden: true }),
      ];
    },
  }));

  expect(["shown", "hidden", "lightHidden", "darkHidden", "both"].map(live.displayOf)).toEqual([
    "flex",
    "none",
    "none",
    "flex",
    "none",
  ]);
});

test("the rules of the breakpoints are written once for the providers that share them, and with withCssVariables={false} too", () => {
  using live = mounted(() => ({
    theme: { breakpoints: wide },
    withCssVariables: false,
    get children() {
      return createComponent(library.OsechiProvider, {
        theme: { spacing: { md: "7px" } },
        get children() {
          return box("inner", { p: { base: 1, md: 2 } });
        },
      });
    },
  }));

  expect(live.stylesOfBreakpoints()).toBe(1);
  expect(live.paddingOf("inner")).toBe("2px");
});

test("a theme that changes its breakpoints keeps the children, and createMatches follows it", () => {
  const [breakpoints, setBreakpoints] = createSignal<Library.OsechiTheme["breakpoints"]>(
    {},
    { ownedWrite: true },
  );
  const values = { base: "base", "1px": "own", md: "md", "2xl": "2xl" };
  let matched: () => string | undefined = () => "";
  const Probe = () => {
    matched = library.createMatches(values);
    return box("probe", { p: { base: 1, md: 2 } });
  };
  using live = mounted(() => ({
    get theme() {
      return { breakpoints: breakpoints() };
    },
    get children() {
      return createComponent(Probe, {});
    },
  }));
  const first = live.host.querySelector("[data-name]");
  const look = () => [live.stylesOfBreakpoints(), live.paddingOf("probe"), matched()];

  setBreakpoints({ md: "9999em" });
  flush();
  expect(look()).toEqual([1, "1px", "own"]);
  setBreakpoints({ md: "2px" });
  flush();
  expect(look()).toEqual([1, "2px", "md"]);
  setBreakpoints({ md: "2px", "2xl": "3px" });
  flush();
  expect(look()).toEqual([1, "2px", "2xl"]);
  expect(live.host.querySelector("[data-name]")).toBe(first);
});

async function expectToFollowTheTheme(Dialog: typeof Library.Drawer | typeof Library.Modal) {
  const [tablet, setTablet] = createSignal("1px", { ownedWrite: true });
  const dialog = {
    opened: true,
    onClose: () => undefined,
    withinPortal: false,
    fullScreenBelow: "tablet",
    "data-name": "dialog",
  };
  using live = mounted(() => ({
    get theme() {
      return { breakpoints: { tablet: tablet() } } as Library.OsechiTheme;
    },
    get children() {
      return createComponent(Dialog as Component<typeof dialog>, dialog);
    },
  }));
  const fills = () => live.host.querySelector("[data-full-screen]") !== null;
  await expect.poll(() => live.host.querySelector('[role="dialog"]')).not.toBeNull();

  expect(fills()).toBe(false);
  setTablet("9999em");
  flush();
  await expect.poll(fills).toBe(true);
}

test("fullScreenBelow of a Drawer takes a breakpoint by its name and follows the theme's width of it", () =>
  expectToFollowTheTheme(library.Drawer));

test("fullScreenBelow of a Modal takes a breakpoint by its name and follows the theme's width of it", () =>
  expectToFollowTheTheme(library.Modal));

test.each([
  { what: "a width that only Grid.breakpoints names", theme: {}, breakpoints: { tablet: "1px" } },
  {
    what: "the theme's width that Grid.breakpoints leaves undefined",
    theme: { breakpoints: { tablet: "1px" } },
    breakpoints: { tablet: undefined },
  },
])("$what switches a column's span", ({ theme, breakpoints }) => {
  const props = {
    type: "container",
    gap: 0,
    breakpoints,
    get children() {
      return createComponent(library.Grid.Col, {
        span: { base: 12, tablet: 6 },
        "data-name": "col",
      } as Parameters<typeof Library.Grid.Col>[0]);
    },
  };
  using live = mounted(() => ({
    theme: theme as Library.OsechiTheme,
    get children() {
      return createComponent(library.Grid, props as Parameters<typeof Library.Grid>[0]);
    },
  }));
  const column = live.host.querySelector<HTMLElement>('[data-name="col"]');

  expect(column?.offsetWidth).toBe((column?.parentElement?.offsetWidth ?? 0) / 2);
});

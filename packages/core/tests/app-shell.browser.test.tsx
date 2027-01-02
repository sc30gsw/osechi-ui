import { render } from "@solidjs/web";
import { createSignal, Errored, flush, Show } from "solid-js";
import { afterAll, afterEach, beforeAll, expect, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import { systemColor } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";

const { AppShell, createAppShellResize, OsechiProvider } =
  (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;

beforeAll(async () => {
  await new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
    document.head.append(stylesheet);
  });
});

afterAll(() => stylesheet.remove());

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const clean of cleanups.splice(0)) clean();
});

function shown(ui: () => ReturnType<typeof AppShell>): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(ui, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}

const handleIn = (host: HTMLElement, section = "navbar") => {
  const handle = host.querySelector<HTMLElement>(`[role="separator"][data-section="${section}"]`);
  if (handle === null) throw new Error("no handle");
  return handle;
};

const pointer = (on: EventTarget, type: string, clientX: number) =>
  on.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, pointerId: 1 }),
  );

const leaving = {
  "its section leaves the page": { isThere: false },
  "the AppShell is disabled": { disabled: true },
  "its section is no longer resizable": { isResizable: false },
} as const;

test.for(Object.entries(leaving))(
  "a drag ends without a call when %s, and every handle works after it comes back",
  async ([, change]) => {
    const heard: string[] = [];
    const [now, setNow] = createSignal<{
      isThere?: boolean;
      disabled?: boolean;
      isResizable?: boolean;
    }>({});
    const resize = createAppShellResize({
      navbar: () => (now().isResizable === false ? undefined : { collapseThreshold: 100 }),
      aside: {},
      onResizeEnd: () => heard.push("end"),
      onCollapseChange: (section, collapsed) => heard.push(`${section} ${collapsed}`),
    });
    const side = { width: 200, breakpoint: 1 };
    const host = shown(() => (
      <AppShell navbar={side} aside={side} resize={resize} disabled={now().disabled}>
        <Show when={now().isThere !== false}>
          <AppShell.Navbar>Files</AppShell.Navbar>
        </Show>
        <AppShell.Main>Text</AppShell.Main>
        <AppShell.Aside>Outline</AppShell.Aside>
      </AppShell>
    ));
    pointer(handleIn(host), "pointerdown", 200);
    pointer(document, "pointermove", 50);
    flush();
    expect(resize.navbar.active()).toBe(true);

    setNow(change);
    flush();
    await Promise.resolve();
    flush();

    expect(resize.navbar.active()).toBe(false);
    expect(resize.navbar.size()).toBeUndefined();
    expect(heard).toEqual(["navbar true"]);

    pointer(document, "pointerup", 50);
    setNow({});
    flush();
    handleIn(host, "aside").dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }),
    );
    flush();
    expect(resize.aside.size()).toBe(210);
  },
);

test("a drag ends on the controller it started on when the AppShell gets another one", () => {
  const ended: string[] = [];
  const named = (name: string) =>
    createAppShellResize({ navbar: {}, onResizeEnd: () => ended.push(name) });
  const [first, second] = [named("first"), named("second")];
  const [resize, setResize] = createSignal(first);
  const host = shown(() => (
    <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={resize()}>
      <AppShell.Navbar>Files</AppShell.Navbar>
    </AppShell>
  ));
  pointer(handleIn(host), "pointerdown", 200);
  pointer(document, "pointermove", 250);
  flush();
  setResize(() => second);
  flush();
  pointer(document, "pointerup", 250);
  flush();
  expect(ended).toEqual(["first"]);
  expect(first.navbar.active()).toBe(false);
});

test("a kept size wider than the window tells the size that shows, and a key starts from it", () => {
  const resize = createAppShellResize({ navbar: {}, initialSizes: { navbar: innerWidth + 500 } });
  const host = shown(() => (
    <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={resize}>
      <AppShell.Navbar>Files</AppShell.Navbar>
    </AppShell>
  ));
  const handle = handleIn(host);
  expect(handle.ariaValueNow).toBe(`${innerWidth}`);
  handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true }));
  flush();
  expect(resize.navbar.size()).toBe(innerWidth - 10);
});

test.for([
  [350, "300"],
  [150, "200"],
] as const)(
  "the value of a handle stays between its least and its most when the app keeps a size of %s",
  ([navbar, value]) => {
    const resize = createAppShellResize({
      navbar: { min: 200, max: 300 },
      initialSizes: { navbar },
    });
    const host = shown(() => (
      <AppShell navbar={{ width: 250, breakpoint: 1 }} resize={resize}>
        <AppShell.Navbar>Files</AppShell.Navbar>
      </AppShell>
    ));
    expect(handleIn(host).ariaValueNow).toBe(value);
  },
);

test("the content does not slide after a cancelled drag, which puts the section back at once", () => {
  const resize = createAppShellResize({ navbar: {} });
  const host = shown(() => (
    <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={resize}>
      <AppShell.Navbar>Files</AppShell.Navbar>
      <AppShell.Main>Text</AppShell.Main>
    </AppShell>
  ));
  const main = host.querySelector("main");
  if (main === null) throw new Error("no main");
  pointer(handleIn(host), "pointerdown", 200);
  pointer(document, "pointermove", 280);
  flush();
  expect(getComputedStyle(main).paddingLeft).toBe("280px");
  pointer(document, "pointercancel", 280);
  flush();
  expect(getComputedStyle(main).paddingLeft).toBe("200px");
});

test("a second handle pressed during a drag does not look dragged", () => {
  const resize = createAppShellResize({ navbar: {}, aside: {} });
  const side = { width: 200, breakpoint: 1 };
  const host = shown(() => (
    <AppShell navbar={side} aside={side} resize={resize}>
      <AppShell.Navbar>Files</AppShell.Navbar>
      <AppShell.Aside>Outline</AppShell.Aside>
    </AppShell>
  ));
  pointer(handleIn(host), "pointerdown", 200);
  handleIn(host, "aside").dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 500, pointerId: 2 }),
  );
  flush();
  expect(handleIn(host).hasAttribute("data-active")).toBe(true);
  expect(handleIn(host, "aside").hasAttribute("data-active")).toBe(false);
  pointer(document, "pointerup", 200);
});

test("the content keeps its padding where the navbar has no width yet", () => {
  const host = shown(() => (
    <AppShell navbar={{ width: { xl: 300 }, breakpoint: 1 }} padding={16}>
      <AppShell.Navbar>Files</AppShell.Navbar>
      <AppShell.Main>Text</AppShell.Main>
    </AppShell>
  ));
  const main = host.querySelector("main");
  if (main === null) throw new Error("no main");
  expect(getComputedStyle(main).paddingLeft).toBe("16px");
});

test("an AppShell refuses a copy of the controller, which holds no sizes", () => {
  const copy = { ...createAppShellResize({ navbar: {} }) };
  const host = shown(() => (
    <Errored fallback={(error) => String(error())}>
      <AppShell navbar={{ width: 200, breakpoint: 1 }} resize={copy}>
        <AppShell.Navbar>Files</AppShell.Navbar>
      </AppShell>
    </Errored>
  ));
  expect(host.textContent).toContain("Give AppShell the controller that createAppShellResize");
});

const inAScroller = (layout: "default" | "alt") => {
  const resize = createAppShellResize({ navbar: {} });
  const host = shown(() => (
    <div style={{ height: "600px" }}>
      <AppShell
        mode="static"
        layout={layout}
        header={{ height: 200 }}
        navbar={{ width: 200, breakpoint: 100 }}
        resize={resize}
      >
        <AppShell.Header>Header</AppShell.Header>
        <AppShell.Navbar>Navbar</AppShell.Navbar>
        <AppShell.Main h={2000}>Main</AppShell.Main>
      </AppShell>
    </div>
  ));
  return getComputedStyle(handleIn(host), "::after");
};

test.for([
  ["default", "388px"],
  ["alt", "288px"],
] as const)(
  "in a shell that scrolls with layout %s, the bar of the navbar sticks to the middle of what is seen of it",
  ([layout, top]) => {
    const bar = inAScroller(layout);
    expect([bar.position, bar.top]).toEqual(["sticky", top]);
  },
);

function partAt(edge: "top" | "bottom", props: Library.AppShellProps) {
  const host = shown(() => (
    <div style={{ height: "400px", width: "300px" }}>
      <AppShell mode="static" header={{ height: 50 }} footer={{ height: 50 }} {...props}>
        <AppShell.Header data-part="header" />
        <Show when={props.navbar}>
          <AppShell.Navbar data-part="navbar" />
        </Show>
        <AppShell.Main h={2000}>Main</AppShell.Main>
        <Show when={props.aside}>
          <AppShell.Aside data-part="aside" />
        </Show>
        <AppShell.Footer data-part="footer" />
      </AppShell>
    </div>
  ));
  const shell = host.querySelector(".osechi-AppShell-root");
  if (shell === null) throw new Error("no shell");
  shell.scrollTop = 200;
  const { left, right, top, bottom } = shell.getBoundingClientRect();
  return document
    .elementFromPoint(props.aside ? right - 40 : left + 40, edge === "top" ? top + 25 : bottom - 25)
    ?.getAttribute("data-part");
}

const beside = { width: 80, breakpoint: 100 };
const overTheContent = { width: 80, breakpoint: 4000 };

test.for([
  ["the footer over the navbar", "footer", { navbar: beside }],
  ["the footer over the aside", "footer", { aside: beside }],
  ["the navbar down to the bottom in the alt layout", "navbar", { navbar: beside, layout: "alt" }],
  ["an open navbar that covers the content", "navbar", { navbar: overTheContent }],
  [
    "an open navbar that covers the content with zIndex 0",
    "navbar",
    { navbar: overTheContent, zIndex: 0 },
  ],
  [
    "the navbar down to the bottom in the alt layout with zIndex 0",
    "navbar",
    { navbar: beside, layout: "alt", zIndex: 0 },
  ],
] as const)("at the bottom of a shell that scrolls the user sees %s", ([, seen, props]) => {
  expect(partAt("bottom", props)).toBe(seen);
});

test.for([
  ["footer", "bottom"],
  ["header", "top"],
] as const)("the %s stays over the navbar of a shell that scrolls with zIndex 0", ([bar, edge]) => {
  expect(partAt(edge, { navbar: beside, zIndex: 0 })).toBe(bar);
});

test.for([
  ["navbar", { navbar: beside }],
  ["aside", { aside: beside }],
] as const)("the %s scrolls under the header of a shell that scrolls", ([, props]) => {
  expect(partAt("top", props)).toBe("header");
});

const aHomeIndicator = { "--app-shell-covered": "34px" };

const boxOf = (host: HTMLElement, selector: string) => {
  const found = host.querySelector(selector);
  if (found === null) throw new Error(`no ${selector}`);
  return found.getBoundingClientRect();
};

test("in a shell that scrolls, an open menu on a phone ends where a footer over a home indicator begins", () => {
  const host = shown(() => (
    <div style={{ height: "100dvh" }}>
      <AppShell
        mode="static"
        style={aHomeIndicator}
        header={{ height: 50 }}
        footer={{ height: 60 }}
        navbar={overTheContent}
      >
        <AppShell.Header>Mail</AppShell.Header>
        <AppShell.Navbar>Files</AppShell.Navbar>
        <AppShell.Main>Text</AppShell.Main>
        <AppShell.Footer>Saved</AppShell.Footer>
      </AppShell>
    </div>
  ));
  const footer = boxOf(host, "footer");
  expect(footer.height).toBe(94);
  expect(boxOf(host, "nav").bottom).toBe(footer.top);
});

test.for([
  ["footer", 0, 220],
  ["header", 200, 210],
] as const)(
  "in a shell that scrolls, a control behind the %s comes out when it takes the focus",
  async ([bar, scrolled, top]) => {
    const host = shown(() => (
      <div style={{ height: "300px" }}>
        <AppShell
          mode="static"
          style={aHomeIndicator}
          header={{ height: 50 }}
          footer={{ height: 60 }}
        >
          <AppShell.Header>Mail</AppShell.Header>
          <AppShell.Main h={2000} pos="relative">
            <button style={{ position: "absolute", top: `${top - 50}px`, height: "30px" }}>
              Open
            </button>
          </AppShell.Main>
          <AppShell.Footer>Saved</AppShell.Footer>
        </AppShell>
      </div>
    ));
    const shell = host.querySelector(".osechi-AppShell-root");
    if (shell === null) throw new Error("no shell");
    shell.scrollTop = scrolled;
    host.querySelector("button")?.focus();
    await expect
      .poll(() => {
        const [control, edge] = [boxOf(host, "button"), boxOf(host, bar)];
        return control.bottom <= edge.top || control.top >= edge.bottom;
      })
      .toBe(true);
  },
);

test.for(["Header", "Footer"] as const)(
  "in a shell that scrolls, typing in a field of the %s leaves the content where it is",
  async (bar) => {
    const Bar = AppShell[bar];
    const host = shown(() => (
      <div style={{ height: "300px" }}>
        <AppShell mode="static" header={{ height: 50 }} footer={{ height: 60 }}>
          <Bar>
            <input aria-label="Search" />
          </Bar>
          <AppShell.Main h={2000}>Main</AppShell.Main>
        </AppShell>
      </div>
    ));
    const [shell, field] = [
      host.querySelector(".osechi-AppShell-root"),
      host.querySelector("input"),
    ];
    if (shell === null || field === null) throw new Error("no field");
    shell.scrollTop = 800;
    field.focus();
    await userEvent.keyboard("abc");
    expect([field.value, shell.scrollTop]).toEqual(["abc", 800]);
  },
);

test.for(["Navbar", "Aside"] as const)(
  "in a shell that scrolls with layout alt, focusing a control in sight in the %s leaves the content where it is",
  async (side) => {
    const Side = AppShell[side];
    const host = shown(() => (
      <div style={{ height: "300px" }}>
        <AppShell
          mode="static"
          layout="alt"
          header={{ height: 50 }}
          footer={{ height: 94 }}
          {...{ [side.toLowerCase()]: beside }}
        >
          <AppShell.Header>Mail</AppShell.Header>
          <Side>
            <button style={{ "margin-top": "250px", height: "30px" }}>Open</button>
          </Side>
          <AppShell.Main h={2000}>Main</AppShell.Main>
          <AppShell.Footer>Saved</AppShell.Footer>
        </AppShell>
      </div>
    ));
    host.querySelector("button")?.focus();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(host.querySelector(".osechi-AppShell-root")?.scrollTop).toBe(0);
  },
);

test("with forced colours the line of a handle under the pointer is drawn in the system's colour", async () => {
  await commands.emulateForcedColors(true);
  try {
    const host = shown(() => {
      const resize = createAppShellResize({ navbar: {} });
      return (
        <AppShell navbar={{ width: 200, breakpoint: 100 }} resize={resize}>
          <AppShell.Navbar>Navbar</AppShell.Navbar>
          <AppShell.Main>Main</AppShell.Main>
        </AppShell>
      );
    });
    const handle = handleIn(host);
    await userEvent.hover(handle);
    await expect
      .poll(() => getComputedStyle(handle, "::before").backgroundColor)
      .toBe(systemColor("Highlight"));
  } finally {
    await commands.emulateForcedColors(false);
  }
});

test("an AppShell goes beside its content from the width the theme gives its breakpoint", () => {
  const host = shown(() => (
    <OsechiProvider theme={{ breakpoints: { sm: "1px", xl: "400em" } }}>
      <AppShell
        header={{ height: { base: 40, sm: 60, xl: 90 } }}
        navbar={{ width: 200, breakpoint: "sm" }}
        aside={{ width: 150, breakpoint: "xl" }}
      >
        <AppShell.Header>Bar</AppShell.Header>
        <AppShell.Navbar>Files</AppShell.Navbar>
        <AppShell.Main>Text</AppShell.Main>
        <AppShell.Aside>Outline</AppShell.Aside>
      </AppShell>
    </OsechiProvider>
  ));
  const boxOf = (selector: string) => {
    const part = host.querySelector(selector);
    if (part === null) throw new Error(`no ${selector}`);
    return part.getBoundingClientRect();
  };

  expect(boxOf("header").height).toBe(60);
  expect(boxOf("nav").width).toBe(200);
  expect(boxOf("aside").width).toBe(window.innerWidth);
});

test("a handle tells the size of its section as soon as the page draws it, and draws it again", () => {
  const resize = createAppShellResize({ navbar: { min: 100 }, header: {} });
  const [disabled, setDisabled] = createSignal(false);
  const host = shown(() => (
    <AppShell
      header={{ height: 56 }}
      navbar={{ width: 200, breakpoint: 1 }}
      resize={resize}
      disabled={disabled()}
    >
      <AppShell.Header>Bar</AppShell.Header>
      <AppShell.Navbar>Files</AppShell.Navbar>
      <AppShell.Main>Text</AppShell.Main>
    </AppShell>
  ));
  const told = () =>
    (["navbar", "header"] as const).map((section) =>
      handleIn(host, section).getAttribute("aria-valuenow"),
    );
  expect(told()).toEqual(["200", "56"]);

  setDisabled(true);
  flush();
  setDisabled(false);
  flush();

  expect(told()).toEqual(["200", "56"]);
});

type Side = NonNullable<Library.AppShellProps["navbar"]>;

test("a side takes a breakpoint that the theme adds, and then a width of its own", () => {
  const added: Readonly<Record<string, string>> = { tablet: "1px" };
  const [breakpoint, setBreakpoint] = createSignal<unknown>("tablet");
  const host = shown(() => (
    <OsechiProvider theme={{ breakpoints: added }}>
      <AppShell navbar={{ width: 200, breakpoint: breakpoint() as Side["breakpoint"] }}>
        <AppShell.Navbar>Files</AppShell.Navbar>
        <AppShell.Main>Text</AppShell.Main>
      </AppShell>
    </OsechiProvider>
  ));
  const widthAt = (next: unknown) => {
    setBreakpoint(next);
    flush();
    return boxOf(host, "nav").width;
  };
  expect(widthAt("tablet"), "the name the theme adds").toBe(200);
  expect(widthAt(4000), "a width above the window").toBe(window.innerWidth);
  expect(widthAt(2), "a width below the window").toBe(200);
  expect(widthAt("tablet"), "the name again").toBe(200);
});

test("a handle tells the new size when the app gives its section another width", async () => {
  const resize = createAppShellResize({ navbar: {} });
  const [width, setWidth] = createSignal(200);
  const host = shown(() => (
    <AppShell navbar={{ width: width(), breakpoint: 1 }} resize={resize} transitionDuration={0}>
      <AppShell.Navbar>Files</AppShell.Navbar>
      <AppShell.Main>Text</AppShell.Main>
    </AppShell>
  ));
  setWidth(260);
  flush();
  await expect.poll(() => handleIn(host).getAttribute("aria-valuenow")).toBe("260");
});

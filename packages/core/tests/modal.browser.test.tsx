import { createComponent, type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { page as browserPage, commands, userEvent } from "vite-plus/test/browser";
import { drawnUntil } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { portalHost } from "#/tests/portal-host.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

type Given = Record<string, unknown>;

function mounted(initial: boolean, given: Given = {}) {
  const [opened, setOpened] = createSignal(initial);
  const closed: string[] = [];
  const host = portalHost();
  const dispose = render(
    () =>
      createComponent(library.Modal, {
        label: "Dialog",
        children: "Body",
        ...given,
        get opened() {
          return opened();
        },
        onClose: () => {
          closed.push("closed");
          setOpened(false);
        },
      } as never),
    host,
  );
  return {
    host,
    opened,
    setOpened,
    closed,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

const content = (host: HTMLElement) => host.querySelector<HTMLElement>("[role=dialog]");

test("an open Modal is a dialog named by its label, and Escape closes it once", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  expect(content(page.host)?.getAttribute("aria-modal")).toBe("true");
  expect(content(page.host)?.getAttribute("aria-labelledby")).toBe(
    page.host.querySelector("h2")?.id,
  );
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(false);
});

test("the close button closes the Modal and a press inside it does not", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  await userEvent.click(page.host.querySelector("h2") as HTMLElement);
  expect(page.opened()).toBe(true);
  await userEvent.click(page.host.querySelector("button") as HTMLElement);
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

test("a press on the overlay closes the Modal", async () => {
  using page = mounted(true);
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  const overlay = page.host.querySelector("[data-slot=dialog-backdrop]") as HTMLElement;
  await browserPage.elementLocator(overlay).click({ position: { x: 2, y: 2 } });
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

const overlayOf = (host: HTMLElement) =>
  host.querySelector<HTMLElement>("[data-slot=dialog-backdrop]");

const shown = (host: HTMLElement) => expect.poll(() => content(host)?.matches(":popover-open"));

test(
  "under reduced motion the Modal runs no transition: it hides as it closes, and still calls onEnterTransitionEnd and onExitTransitionEnd once each",
  { tags: ["rule:modal-motion-on-presence"] },
  async () => {
    await commands.emulateReducedMotion(true);
    try {
      const ends: string[] = [];
      using page = mounted(false, {
        transitionProps: { transition: "fade", duration: 400 },
        onEnterTransitionEnd: () => ends.push("enter"),
        onExitTransitionEnd: () => ends.push("exit"),
      });
      page.setOpened(true);
      flush();
      await drawnUntil(() => ends.length > 0, "no transition end was called");
      expect(ends).toEqual(["enter"]);
      const dialog = content(page.host) as HTMLElement;
      expect(getComputedStyle(dialog).transitionDuration, "the content's duration").toBe("0s");
      page.setOpened(false);
      flush();
      await Promise.resolve();
      expect(dialog.matches(":popover-open"), "shown as it closes").toBe(false);
      await Promise.resolve();
      expect(ends, "as it closes").toEqual(["enter", "exit"]);
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
);

test(
  "under reduced motion an exitDelay still applies: the closing Modal stays shown until it has passed, then hides and calls onExitTransitionEnd once",
  { tags: ["rule:modal-motion-on-presence"] },
  async () => {
    await commands.emulateReducedMotion(true);
    try {
      const ends: string[] = [];
      using page = mounted(false, {
        transitionProps: { transition: "fade", duration: 400, exitDelay: 300 },
        onEnterTransitionEnd: () => ends.push("enter"),
        onExitTransitionEnd: () => ends.push("exit"),
      });
      page.setOpened(true);
      flush();
      await drawnUntil(() => ends.length > 0, "no transition end was called");
      expect(ends).toEqual(["enter"]);
      const dialog = content(page.host) as HTMLElement;
      page.setOpened(false);
      flush();
      expect(dialog.matches(":popover-open"), "shown as it closes").toBe(true);
      expect(ends, "as it closes").toEqual(["enter"]);
      await expect.poll(() => ends).toEqual(["enter", "exit"]);
      expect(dialog.matches(":popover-open"), "shown once its delay has passed").toBe(false);
    } finally {
      await commands.emulateReducedMotion(false);
    }
  },
);

test(
  "a Modal inside another Modal takes none of the outer Modal's motion: its own transition, no delay, no opacity, transform or origin the outer one moves by, and its own timing function",
  { tags: ["rule:modal-motion-on-presence"] },
  async () => {
    const { Modal } = library;
    const [inner, setInner] = createSignal(false);
    const ends: string[] = [];
    const outer = {
      transition: {
        in: { opacity: "0.6", transform: "translateY(0)" },
        out: { opacity: "0.4", transform: "translateY(-30px)" },
        common: { "transform-origin": "top left" },
        transitionProperty: "opacity, transform",
      },
      enterDelay: 300,
      exitDelay: 300,
      timingFunction: "linear",
    };
    const shrinks = { in: {}, out: { transform: "scale(0.5)" }, transitionProperty: "transform" };
    using page = mountedParts(() => (
      <Modal opened label="Outer" transitionProps={outer}>
        <Modal
          opened={inner()}
          label="Inner"
          onClose={() => setInner(false)}
          onEnterTransitionEnd={() => ends.push("enter")}
          transitionProps={{ transition: shrinks }}
        >
          Inner body
        </Modal>
      </Modal>
    ));
    await shown(page.host).toBe(true);
    setInner(true);
    flush();
    await drawnUntil(() => ends.length > 0, "no transition end was called");
    expect(ends).toEqual(["enter"]);
    const [dialog, overlay] = ["[role=dialog]", "[data-slot=dialog-backdrop]"].map(
      (selector) => page.host.querySelectorAll<HTMLElement>(selector)[1] as HTMLElement,
    );
    await drawnUntil(
      () => dialog.getAnimations().length === 0,
      "the inner content still runs a transition",
    );
    const open = getComputedStyle(dialog);
    expect(open.transitionProperty, "the content's property").toBe("transform");
    expect(open.transitionDelay, "the content's enter delay").toBe("0s");
    expect(getComputedStyle(overlay).transitionDelay, "the overlay's enter delay").toBe("0s");
    expect(open.opacity, "the content's opacity").toBe("1");
    expect(open.transform, "the content's transform").toBe("none");
    expect(open.transformOrigin, "the content's origin").not.toBe("0px 0px");
    expect(open.transitionTimingFunction, "the content's timing function").not.toBe("linear");
    setInner(false);
    flush();
    await expect.poll(() => dialog.hasAttribute("data-ending-style")).toBe(true);
    const closing = getComputedStyle(dialog);
    expect(closing.transitionDelay, "the content's exit delay").toBe("0s");
    expect(getComputedStyle(overlay).transitionDelay, "the overlay's exit delay").toBe("0s");
    expect(closing.opacity, "the content's opacity as it closes").toBe("1");
  },
);

test(
  "a Modal moves by the transform origin of its in side while it is open and by that of its out side while it closes",
  { tags: ["rule:modal-motion-on-presence"] },
  async () => {
    const moves = {
      in: { transform: "scale(1)", "transform-origin": "10px 20px" },
      out: { transform: "scale(0.5)", "transform-origin": "30px 40px" },
      transitionProperty: "transform",
    };
    using page = mounted(true, { transitionProps: { transition: moves, duration: 400 } });
    await shown(page.host).toBe(true);
    const dialog = content(page.host) as HTMLElement;
    await expect.poll(() => dialog.hasAttribute("data-starting-style")).toBe(false);
    expect(getComputedStyle(dialog).transformOrigin, "the origin while open").toBe("10px 20px");
    await drawnUntil(
      () => dialog.getAnimations().length === 0,
      "the content still runs its enter transition",
    );
    page.setOpened(false);
    flush();
    await expect.poll(() => dialog.hasAttribute("data-ending-style")).toBe(true);
    expect(getComputedStyle(dialog).transformOrigin, "the origin as it closes").toBe("30px 40px");
  },
);

test("zIndex changes nothing a user sees: the open Modal stays over a page element with the highest z-index", async () => {
  const cover = document.createElement("div");
  Object.assign(cover.style, { position: "fixed", inset: "0", zIndex: "2147483647" });
  document.body.append(cover);
  try {
    using page = mounted(true, { zIndex: -1 });
    await shown(page.host).toBe(true);
    const dialog = content(page.host) as HTMLElement;
    const { left, top, width, height } = dialog.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    expect(dialog.contains(hit), "the dialog is under the pointer").toBe(true);
  } finally {
    cover.remove();
  }
});

test("closeOnEscape false keeps the Modal open on Escape and calls no onClose", async () => {
  using page = mounted(true, { closeOnEscape: false });
  await shown(page.host).toBe(true);
  await userEvent.keyboard("{Escape}");
  await atRest();
  expect(page.opened()).toBe(true);
  expect(page.closed).toEqual([]);
  expect(content(page.host)?.matches(":popover-open")).toBe(true);
});

test("closeOnClickOutside false keeps the Modal open on a press on the overlay", async () => {
  using page = mounted(true, { closeOnClickOutside: false });
  await shown(page.host).toBe(true);
  await browserPage
    .elementLocator(overlayOf(page.host) as HTMLElement)
    .click({ position: { x: 2, y: 2 } });
  await atRest();
  expect(page.opened()).toBe(true);
  expect(page.closed).toEqual([]);
});

test("withOverlay false renders no overlay, and withCloseButton false no Close button", async () => {
  using page = mounted(true, { withOverlay: false, withCloseButton: false });
  await shown(page.host).toBe(true);
  expect(overlayOf(page.host)).toBeNull();
  expect(page.host.querySelector("button")).toBeNull();
  expect(page.host.querySelector("h2")?.textContent).toBe("Dialog");
});

test("closeButtonProps reach the Close button", async () => {
  using page = mounted(true, { closeButtonProps: { "aria-label": "Dismiss", "data-kept": "y" } });
  await shown(page.host).toBe(true);
  const close = page.host.querySelector("button");
  expect(close?.getAttribute("aria-label")).toBe("Dismiss");
  expect(close?.getAttribute("data-kept")).toBe("y");
  await userEvent.click(close as HTMLElement);
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

test.each([
  [true, true],
  [false, false],
])(
  "with returnFocus %s, closing the Modal returns focus to the opener: %s",
  async (returnFocus, returns) => {
    const opener = document.createElement("button");
    opener.textContent = "Open";
    document.body.append(opener);
    try {
      using page = mounted(false, { returnFocus });
      opener.focus();
      page.setOpened(true);
      flush();
      await shown(page.host).toBe(true);
      await expect.poll(() => page.host.contains(document.activeElement)).toBe(true);
      await userEvent.click(page.host.querySelector("button") as HTMLElement);
      await expect.poll(() => page.opened()).toBe(false);
      await atRest();
      expect(document.activeElement === opener).toBe(returns);
    } finally {
      opener.remove();
    }
  },
);

test.each([
  [true, false],
  [false, true],
])(
  "with trapFocus %s, the page behind the open Modal can take focus: %s",
  async (trapFocus, can) => {
    const behind = document.createElement("button");
    behind.textContent = "Behind";
    document.body.append(behind);
    try {
      using page = mounted(false, { trapFocus });
      page.setOpened(true);
      flush();
      await shown(page.host).toBe(true);
      await atRest();
      behind.focus();
      expect(document.activeElement === behind).toBe(can);
    } finally {
      behind.remove();
    }
  },
);

test.each([
  [true, true],
  [false, false],
])(
  "with lockScroll %s, the page behind the open Modal is locked: %s",
  async (lockScroll, locked) => {
    expect(getComputedStyle(document.documentElement).overflow).not.toBe("hidden");
    using page = mounted(false, { lockScroll });
    page.setOpened(true);
    flush();
    await shown(page.host).toBe(true);
    await atRest();
    const during = [document.documentElement, document.body].map(
      (node) => getComputedStyle(node).overflow,
    );
    expect(during.some((overflow) => overflow === "hidden") || during.includes("clip")).toBe(
      locked,
    );
  },
);

test.each([
  [true, "true"],
  [false, null],
])("with lockScroll %s, the open dialog's aria-modal is %s", async (lockScroll, ariaModal) => {
  using page = mounted(true, { lockScroll });
  await shown(page.host).toBe(true);
  expect(content(page.host)?.getAttribute("aria-modal")).toBe(ariaModal);
});

test("a Modal that does not keep its content mounted holds none while closed", async () => {
  using page = mounted(true);
  await shown(page.host).toBe(true);
  expect(page.host.textContent).toContain("Body");
  page.setOpened(false);
  flush();
  await expect.poll(() => page.host.textContent?.includes("Body")).toBe(false);
});

test.each([
  ["activity", false],
  ["display-none", true],
])(
  "a kept closed Modal with keepMountedMode %s keeps its content and is display none: %s",
  async (keepMountedMode, hidden) => {
    using page = mounted(true, { keepMounted: true, keepMountedMode });
    await shown(page.host).toBe(true);
    page.setOpened(false);
    flush();
    await expect.poll(() => content(page.host)?.matches(":popover-open") ?? false).toBe(false);
    expect(page.host.textContent).toContain("Body");
    expect(
      page.host.querySelector<HTMLElement>(".osechi-Modal-root")?.style.display === "none",
    ).toBe(hidden);
  },
);

function buttonBehind(style = "") {
  const button = document.createElement("button");
  button.textContent = "Behind";
  button.style.cssText = style;
  let pressed = 0;
  button.addEventListener("click", () => {
    pressed += 1;
  });
  document.body.append(button);
  return {
    button,
    pressed: () => pressed,
    [Symbol.dispose]() {
      button.remove();
    },
  };
}

test.each([
  { padding: undefined, room: 4, between: 12 },
  { padding: 4, room: 2, between: 2 },
  { padding: 0, room: 0, between: 0 },
])(
  "with padding $padding, the header paints nothing in the $room pixels above the first field, where its focus ring is, and stays $between pixels above it",
  async ({ padding, room, between }) => {
    using page = mounted(true, {
      padding,
      get children() {
        return createComponent(library.TextInput, { "aria-label": "Name" });
      },
    });
    await atRest();
    const header = page.host.querySelector("header") as HTMLElement;
    const close = header.querySelector("button") as HTMLElement;
    const field = page.host.querySelector("input") as HTMLElement;
    const end = field.getBoundingClientRect().top;
    expect(end - close.getBoundingClientRect().bottom, "between").toBeCloseTo(between, 1);
    const { top } = header.getBoundingClientRect();
    expect(end - top - header.clientTop - header.clientHeight, "unpainted").toBe(room);
    const style = getComputedStyle(header);
    expect(style.backgroundClip).toBe("padding-box");
    expect(style.borderBottomColor).toBe("rgba(0, 0, 0, 0)");
  },
);

test("a short Modal is as tall as its content, and one taller than the window stays inside it and scrolls to its end", async () => {
  {
    using page = mounted(true);
    await shown(page.host).toBe(true);
    const dialog = content(page.host) as HTMLElement;
    expect(dialog.getBoundingClientRect().height).toBeLessThan(window.innerHeight / 2);
  }
  const tall = document.createElement("div");
  tall.style.height = "3000px";
  const end = document.createElement("button");
  end.textContent = "End";
  using page = mounted(true, { children: [tall, end] });
  await shown(page.host).toBe(true);
  const dialog = content(page.host) as HTMLElement;
  const box = dialog.getBoundingClientRect();
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeLessThanOrEqual(window.innerHeight);
  expect(dialog.scrollHeight).toBeGreaterThan(dialog.clientHeight);
  dialog.scrollTop = dialog.scrollHeight;
  const reached = end.getBoundingClientRect();
  expect(reached.top).toBeGreaterThanOrEqual(box.top);
  expect(reached.bottom).toBeLessThanOrEqual(box.bottom);
});

const barOf = (area: HTMLElement) =>
  area.querySelector(":scope > [class*=scrollbar][data-orientation=vertical]") as HTMLElement;

function isDrawnAt(bar: HTMLElement, y: number): boolean {
  const { left, width } = bar.getBoundingClientRect();
  return bar.contains(document.elementFromPoint(left + width / 2, y));
}

test("the scrollbar of a Modal's own scroll area is over its header, and one of a scroll area in its body goes under it", async () => {
  const always = library.ScrollArea.Autosize.withProps({ type: "always" });
  const lines = (height: number) => {
    const block = document.createElement("div");
    block.style.height = `${height}px`;
    return block;
  };
  using page = mounted(true, {
    scrollAreaComponent: always,
    get children() {
      return [
        createComponent(library.ScrollArea, {
          type: "always",
          "data-testid": "inner",
          style: { height: "200px" },
          get children() {
            return lines(600);
          },
        }),
        lines(3000),
      ];
    },
  });
  await shown(page.host).toBe(true);
  await atRest();
  const dialog = content(page.host) as HTMLElement;
  const header = dialog.querySelector("header") as HTMLElement;
  const inner = dialog.querySelector("[data-testid=inner]") as HTMLElement;
  const outerBar = barOf(
    header.closest<HTMLElement>("[class*=ScrollArea][class*=root]") as HTMLElement,
  );
  const underTheHeader = header.getBoundingClientRect().bottom - 10;
  await expect.poll(() => isDrawnAt(outerBar, underTheHeader)).toBe(true);

  const innerBar = barOf(inner);
  await expect
    .poll(() => isDrawnAt(innerBar, innerBar.getBoundingClientRect().top + 20))
    .toBe(true);
  const viewport = header.parentElement?.closest<HTMLElement>("[class*=viewport]") as HTMLElement;
  viewport.scrollTop = 60;
  await atRest();
  expect(innerBar.getBoundingClientRect().top).toBeLessThan(underTheHeader);
  expect(isDrawnAt(innerBar, underTheHeader)).toBe(false);
});

function ScrollerOfTheApp(props: { readonly children?: JSX.Element }) {
  return (
    <div class="app-viewport" style={{ "max-height": "60dvh", overflow: "auto" }}>
      {props.children}
    </div>
  );
}

test.each([
  ["beside the body of a Modal", library.Box, {}],
  [
    "beside the body of a Modal that has the library's scroll area",
    library.Box,
    { scrollAreaComponent: library.ScrollArea.Autosize },
  ],
  [
    "in the body of a Modal that has the app's own scroller",
    library.Modal.Body,
    { scrollAreaComponent: ScrollerOfTheApp },
  ],
])("a scroll area %s goes under the header", async (_name, Around, given) => {
  const tall = document.createElement("div");
  tall.style.height = "3000px";
  using page = mountedParts(() =>
    createComponent(library.Modal.Root, {
      ...given,
      opened: true,
      onClose: () => undefined,
      get children() {
        return createComponent(library.Modal.Content, {
          get children() {
            return [
              createComponent(library.Modal.Header, {
                children: "Title",
                style: { height: "80px" },
              }),
              createComponent(Around, {
                get children() {
                  return createComponent(library.ScrollArea, {
                    type: "always",
                    "data-testid": "inner",
                    style: { height: "200px", "margin-inline-end": "40px" },
                    get children() {
                      const lines = document.createElement("div");
                      lines.style.height = "600px";
                      return lines;
                    },
                  });
                },
              }),
              tall,
            ];
          },
        });
      },
    }),
  );
  await shown(page.host).toBe(true);
  await atRest();
  const dialog = content(page.host) as HTMLElement;
  const header = dialog.querySelector("header") as HTMLElement;
  const bar = barOf(dialog.querySelector("[data-testid=inner]") as HTMLElement);
  await expect.poll(() => isDrawnAt(bar, bar.getBoundingClientRect().top + 20)).toBe(true);
  const scroller = header.closest<HTMLElement>("[class*=viewport]") ?? dialog;
  scroller.scrollTop = 60;
  await atRest();
  const underTheHeader = header.getBoundingClientRect().bottom - 10;
  expect(bar.getBoundingClientRect().top).toBeLessThan(underTheHeader);
  expect(isDrawnAt(bar, underTheHeader)).toBe(false);
});

test.each([{ lockScroll: false }, { trapFocus: false }])(
  "with %o the overlay takes a press where the page behind has a button, and closes the Modal only while closeOnClickOutside is on",
  async (given) => {
    using behind = buttonBehind("position:fixed;left:0;bottom:0;width:6rem;height:3rem");
    const pressBehind = () => {
      const { height } = behind.button.getBoundingClientRect();
      return userEvent.click(document.documentElement, {
        position: { x: 10, y: window.innerHeight - height / 2 },
        force: true,
      });
    };
    {
      using page = mounted(true, { closeOnClickOutside: false, ...given });
      await shown(page.host).toBe(true);
      await pressBehind();
      await atRest();
      expect(page.opened()).toBe(true);
    }
    using page = mounted(true, given);
    await shown(page.host).toBe(true);
    await pressBehind();
    await expect.poll(() => page.opened()).toBe(false);
    expect(behind.pressed(), "presses the page behind heard").toBe(0);
  },
);

test.each([{ lockScroll: false }, { trapFocus: false }])(
  "with %o and no overlay a press on the page behind reaches it, and closes the Modal only while closeOnClickOutside is on",
  async (given) => {
    using behind = buttonBehind("position:fixed;left:0;top:0;width:6rem;height:3rem");
    {
      using page = mounted(true, { closeOnClickOutside: false, withOverlay: false, ...given });
      await shown(page.host).toBe(true);
      await userEvent.click(behind.button);
      expect(behind.pressed()).toBe(1);
      await atRest();
      expect(page.opened()).toBe(true);
    }
    using page = mounted(true, { withOverlay: false, ...given });
    await shown(page.host).toBe(true);
    await userEvent.click(behind.button);
    expect(behind.pressed()).toBe(2);
    await expect.poll(() => page.opened()).toBe(false);
  },
);

test("with trapFocus false, Escape closes the Modal only while focus is inside it", async () => {
  using behind = buttonBehind();
  using page = mounted(true, { trapFocus: false });
  await shown(page.host).toBe(true);
  behind.button.focus();
  await userEvent.keyboard("{Escape}");
  await atRest();
  expect(page.opened()).toBe(true);
  (page.host.querySelector("button") as HTMLElement).focus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => page.opened()).toBe(false);
  expect(page.closed).toEqual(["closed"]);
});

function mountedParts(view: () => JSX.Element) {
  const host = portalHost();
  const dispose = render(view, host);
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test.each(
  ["Modal.Content", "Modal.Root attributes"].flatMap((way) =>
    ["aria-labelledby", "ARIA-LABELLEDBY", "Aria-Labelledby"].flatMap((key) =>
      [true, false].map((titled) => [way, key, titled] as const),
    ),
  ),
)(
  "a dialog whose aria-labelledby a consumer gives by %s as %s, with a Modal.Title: %s, is named by the consumer's element",
  async (way, key, titled) => {
    const { Modal } = library;
    const given = { [key]: "profile-heading" };
    using page = mountedParts(() => (
      <Modal.Root opened attributes={{ content: way === "Modal.Content" ? {} : given }}>
        <Modal.Content {...(way === "Modal.Content" ? given : {})}>
          <h3 id="profile-heading">Profile</h3>
          {titled ? <Modal.Title>Settings</Modal.Title> : null}
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ));
    await shown(page.host).toBe(true);
    expect(content(page.host)?.getAttribute("aria-labelledby")).toBe("profile-heading");
  },
);

test.each([true, false])(
  "a dialog no consumer labels names its Modal.Title, or has no aria-labelledby without one: %s",
  async (titled) => {
    const { Modal } = library;
    using page = mountedParts(() => (
      <Modal.Root opened>
        <Modal.Content>
          {titled ? <Modal.Title>Settings</Modal.Title> : null}
          <Modal.Body>Body</Modal.Body>
        </Modal.Content>
      </Modal.Root>
    ));
    await shown(page.host).toBe(true);
    expect(content(page.host)?.getAttribute("aria-labelledby")).toBe(
      titled ? (page.host.querySelector("h2")?.id ?? "") : null,
    );
  },
);

type Remount = "keepMounted" | "theme" | "theme over defaultProps";

const remounts: readonly Remount[] = ["keepMounted", "theme", "theme over defaultProps"];

test.each(
  remounts.flatMap((change) => [
    { built: "Modal", themed: "Modal", change },
    { built: "Modal.Root", themed: "ModalRoot", change },
  ]),
)(
  "an open $built keeps the input a user typed into, and its value, when $change changes",
  async ({ built, themed, change }) => {
    const { Modal, OsechiProvider, TextInput } = library;
    const keep = { defaultProps: { keepMounted: true } };
    const kept = change === "theme over defaultProps" ? { [themed]: keep } : {};
    const [keepMounted, setKeepMounted] = createSignal(false);
    const [theme, setTheme] = createSignal<object>({ components: kept });
    const field = () => <TextInput label="Name" />;
    using page = mountedParts(() => (
      <OsechiProvider theme={theme()}>
        {built === "Modal" ? (
          <Modal opened label="Profile" keepMounted={keepMounted()}>
            {field()}
          </Modal>
        ) : (
          <Modal.Root opened keepMounted={keepMounted()}>
            <Modal.Content>
              <Modal.Title>Profile</Modal.Title>
              <Modal.Body>{field()}</Modal.Body>
            </Modal.Content>
          </Modal.Root>
        )}
      </OsechiProvider>
    ));
    await shown(page.host).toBe(true);
    const typedInto = page.host.querySelector("input") as HTMLInputElement;
    await userEvent.type(typedInto, "abc");
    if (change === "keepMounted") setKeepMounted(true);
    else setTheme({ primaryColor: "grape", components: kept });
    flush();
    await shown(page.host).toBe(true);
    const input = page.host.querySelector("input");
    expect(input === typedInto, "the same input").toBe(true);
    expect(input?.value).toBe("abc");
  },
);

test("of two Modals in portals, one inside the other, the inner one takes focus, is not inert, and one Escape closes both", async () => {
  const [outer, setOuter] = createSignal(true);
  const [inner, setInner] = createSignal(true);
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(
    () =>
      createComponent(library.Modal, {
        label: "Outer",
        get opened() {
          return outer();
        },
        onClose: () => setOuter(false),
        get children() {
          return createComponent(library.Modal, {
            label: "Inner",
            get opened() {
              return inner();
            },
            onClose: () => setInner(false),
            get children() {
              return createComponent(library.TextInput, { label: "Name" } as never);
            },
          } as never);
        },
      } as never),
    host,
  );
  try {
    const named = (label: string) => browserPage.getByRole("dialog", { name: label, exact: true });
    await expect.element(named("Inner")).toBeVisible();
    const field = browserPage.getByRole("textbox", { name: "Name" });
    await userEvent.fill(field, "Aki");
    expect(field.element().closest("[inert]")).toBe(null);
    expect(host.querySelector("[role=dialog]")).toBe(null);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => [outer(), inner()]).toEqual([false, false]);
    await expect.poll(() => named("Outer").elements().length).toBe(0);
  } finally {
    dispose();
    document.querySelector("[data-osechi-shared-portal-node]")?.remove();
    host.remove();
  }
});

test("a Modal that opens focuses the element it marks data-autofocus itself, not one a closed Modal inside it marks", async () => {
  const { Modal } = library;
  const [opened, setOpened] = createSignal(false);
  using page = mountedParts(() => (
    <Modal opened={opened()} label="Outer" withinPortal={false}>
      <Modal opened={false} label="Inner" keepMounted withinPortal={false}>
        <input aria-label="Inner field" data-autofocus="" />
      </Modal>
      <input aria-label="Outer field" data-autofocus="" />
    </Modal>
  ));
  setOpened(true);
  flush();
  await shown(page.host).toBe(true);
  await expect.poll(() => document.activeElement?.getAttribute("aria-label")).toBe("Outer field");
});

test("a closing Modal stays until the longer exit of its overlay has run", async () => {
  using page = mounted(true, {
    transitionProps: { duration: 0 },
    overlayProps: { transitionProps: { exitDuration: 600 } },
  });
  await expect.poll(() => content(page.host)?.matches(":popover-open")).toBe(true);
  const overlay = () => page.host.querySelector<HTMLElement>("[data-slot=dialog-backdrop]");
  await drawnUntil(() => {
    const drawn = overlay();
    return drawn !== null && getComputedStyle(drawn).opacity === "1";
  }, "the overlay is not drawn");
  page.setOpened(false);
  flush();
  await expect.poll(() => overlay()?.hasAttribute("data-ending-style")).toBe(true);
  expect(getComputedStyle(overlay() as HTMLElement).transitionDuration).toBe("0.6s");
  await expect.poll(() => overlay()?.checkVisibility() ?? false).toBe(false);
});

test("a Modal written in a form gives the form none of its fields, and a submit button in it submits nothing", async () => {
  let submits = 0;
  using page = mountedParts(() => (
    <form onSubmit={() => (submits += 1)}>
      <library.Modal opened label="Rename">
        <input name="name" value="Aki" />
        <button type="submit">Save</button>
      </library.Modal>
    </form>
  ));
  await browserPage.getByRole("button", { name: "Save" }).click();
  const form = page.host.querySelector("form") as HTMLFormElement;
  expect([...new FormData(form).keys()]).toEqual([]);
  expect(submits).toBe(0);
});

test("with trapFocus false in a shadow root, Escape closes the Modal while focus is inside it", async () => {
  const host = portalHost();
  const root = host.attachShadow({ mode: "open" });
  let closed = 0;
  const dispose = render(
    () => (
      <library.Modal
        opened
        trapFocus={false}
        withinPortal={false}
        label="Dialog"
        onClose={() => (closed += 1)}
      >
        <input aria-label="Field" />
      </library.Modal>
    ),
    root,
  );
  await expect.poll(() => root.querySelector("[role=dialog]")?.matches(":popover-open")).toBe(true);
  root.querySelector("input")?.focus();
  await userEvent.keyboard("{Escape}");
  expect(closed).toBe(1);
  dispose();
  host.remove();
});

function mountedLoading(
  parts: (isLate: () => boolean) => Given,
  loadReadBeside: "content" | "content and page" = "content",
) {
  const [opened, setOpened] = createSignal(true);
  const [isLate, setIsLate] = createSignal(false);
  const [user, setUser] = createSignal("Aki");
  const load = Promise.withResolvers<string>();
  const closed: string[] = [];
  const page = mountedParts(() => {
    const name = createMemo(() => (user() === "Aki" ? Promise.resolve("Aki") : load.promise));
    return (
      <>
        <p>{loadReadBeside === "content" ? "Page" : name()}</p>
        <library.Modal
          opened={opened()}
          onClose={() => {
            closed.push("closed");
            setOpened(false);
          }}
          transitionProps={{ duration: 0 }}
          attributes={{ content: { "aria-label": "Dialog" } }}
          {...parts(isLate)}
        >
          <Loading fallback="Loading">
            <output>{name()}</output>
          </Loading>
        </library.Modal>
      </>
    );
  });
  return {
    ...page,
    opened,
    setOpened,
    closed,
    showLate: () => setIsLate(true),
    startLoad: () => setUser("Bea"),
    endLoad: () => load.resolve("Bea"),
  };
}

const lateParts: Record<string, (isLate: () => boolean) => Given> = {
  label: (isLate) => ({
    get label() {
      return isLate() ? "Name" : undefined;
    },
  }),
  "Close button": (isLate) => ({
    label: "Name",
    get withCloseButton() {
      return isLate();
    },
  }),
  overlay: (isLate) => ({
    label: "Name",
    get withOverlay() {
      return isLate();
    },
  }),
};

const loadStarts = { "in the same tick": false, "a microtask later": true };

for (const [part, parts] of Object.entries(lateParts)) {
  for (const [when, isLater] of Object.entries(loadStarts)) {
    test(`a Modal closes while its content loads again, when its ${part} appeared and the load started ${when}`, async () => {
      using page = mountedLoading(parts);
      await expect.poll(() => page.host.querySelector("output")?.textContent).toBe("Aki");
      await shown(page.host).toBe(true);
      page.showLate();
      if (isLater) await Promise.resolve();
      page.startLoad();
      await new Promise(requestAnimationFrame);
      page.setOpened(false);
      await shown(page.host).toBe(false);
      expect(page.opened()).toBe(false);
    });
  }
}

test("a Modal closed in the tick of a load that the page waits for closes at once, and a later Escape asks nothing of it", async () => {
  using page = mountedLoading(() => ({ label: "Name" }), "content and page");
  await expect.poll(() => page.host.querySelector("output")?.textContent).toBe("Aki");
  await shown(page.host).toBe(true);
  page.startLoad();
  page.setOpened(false);
  await shown(page.host).toBe(false);
  await userEvent.keyboard("{Escape}");
  expect(page.closed).toEqual([]);
  page.endLoad();
  await expect.poll(() => page.opened()).toBe(false);
});

const openings = [
  { modal: "a Modal", keepMounted: false, loadReadBeside: "content and page" },
  { modal: "a keepMounted Modal", keepMounted: true, loadReadBeside: "content and page" },
  { modal: "a keepMounted Modal", keepMounted: true, loadReadBeside: "content" },
] as const;

for (const { modal, keepMounted, loadReadBeside } of openings) {
  test(`${modal} opened in the tick of a load that the ${loadReadBeside} read stays closed until the load ends, then shows what it loaded`, async () => {
    using page = mountedLoading(() => ({ label: "Name", keepMounted }), loadReadBeside);
    await expect.poll(() => page.host.querySelector("output")?.textContent).toBe("Aki");
    page.setOpened(false);
    await shown(page.host).toBe(false);
    page.setOpened(true);
    page.startLoad();
    const openWhileLoading: boolean[] = [];
    for (let frame = 0; frame < 10; frame += 1) {
      await new Promise(requestAnimationFrame);
      openWhileLoading.push(content(page.host)?.matches(":popover-open") === true);
    }
    expect(openWhileLoading).not.toContain(true);
    await userEvent.keyboard("{Escape}");
    expect(page.closed).toEqual([]);
    page.endLoad();
    await shown(page.host).toBe(true);
    expect(page.host.querySelector("output")?.textContent).toBe("Bea");
  });
}

test("a theme's spacing, sizes and weights reach the padding and the text of a Modal", async () => {
  const themed = {
    "--osechi-spacing-md": "2rem",
    "--osechi-font-size-sm": "1.25rem",
    "--osechi-font-size-md": "1.5rem",
    "--osechi-font-weight-medium": "600",
  };
  const page = document.documentElement;
  for (const [name, value] of Object.entries(themed)) page.style.setProperty(name, value);
  try {
    using modal = mounted(true);
    await expect.poll(() => content(modal.host)?.matches(":popover-open")).toBe(true);
    const styleOf = (part: string) =>
      getComputedStyle(modal.host.querySelector(`.osechi-Modal-${part}`) as HTMLElement);
    expect(styleOf("header").paddingLeft).toBe("48px");
    expect(styleOf("body").paddingLeft).toBe("48px");
    expect(styleOf("body").fontSize).toBe("20px");
    expect(styleOf("title").fontSize).toBe("24px");
    expect(styleOf("title").fontWeight).toBe("600");
  } finally {
    for (const name of Object.keys(themed)) page.style.removeProperty(name);
  }
});

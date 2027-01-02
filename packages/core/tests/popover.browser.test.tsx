import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, createStore, Errored, flush, Loading, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { ModalProps, PopoverProps, TransitionName } from "#/src/index.ts";
import { ended, endsByHand, framesDrawn, heldPartway } from "#/tests/moments.ts";
import { basic, library, listeners, logged, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Modal, Popover, Tooltip } = library;

const atRest = async (element: HTMLElement) => {
  await expect.poll(() => element.hasAttribute("data-starting-style")).toBe(false);
  await Promise.all(element.getAnimations().map(({ finished }) => finished));
  return element.getBoundingClientRect();
};

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const outside = () =>
  document.documentElement.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));

test("a press on the target opens the dropdown under it and the next one closes it, and each callback is called once", async () => {
  const log = logged();
  using page = basic(listeners(log));
  await userEvent.click(page.get("target"));
  await page.opens();
  const target = page.get("target").getBoundingClientRect();
  const dropdown = await atRest(page.get("dropdown"));
  expect(dropdown.top - target.bottom).toBeCloseTo(8, 0);
  expect(dropdown.left + dropdown.width / 2).toBeCloseTo(target.left + target.width / 2, 0);
  expect(page.get("dropdown").dataset.position).toBe("bottom");
  expect(document.activeElement).toBe(page.get("target"));
  await userEvent.click(page.get("target"));
  await page.closes();
  expect(log.said).toEqual(["change:true", "open", "change:false", "close"]);
});

test("the dropdown is hidden while a target that has a tooltip of its own is scrolled out of view", async () => {
  using page = shown(() => (
    <div data-testid="scroller" style={{ height: "100px", overflow: "auto" }}>
      <Popover defaultOpened>
        <Popover.Target>
          <Tooltip label="More">
            <button type="button">Target</button>
          </Tooltip>
        </Popover.Target>
        <Popover.Dropdown data-testid="layer">Content</Popover.Dropdown>
      </Popover>
      <div style={{ height: "1000px" }} />
    </div>
  ));
  const isShown = () => page.find("layer")?.checkVisibility({ visibilityProperty: true }) === true;
  await expect.poll(isShown).toBe(true);
  await framesDrawn();
  page.get("scroller").scrollTop = 500;
  await expect.poll(isShown).toBe(false);
  page.get("scroller").scrollTop = 0;
  await expect.poll(isShown).toBe(true);
});

test("the target names the dropdown while it is open", async () => {
  using page = basic({ id: "menu" });
  const target = page.get("target");
  await expect.poll(() => target.id).toBe("menu");
  expect(target.getAttribute("aria-haspopup")).toBe("dialog");
  expect(target.getAttribute("aria-expanded")).toBe("false");
  expect(target.hasAttribute("aria-controls")).toBe(false);
  await userEvent.click(target);
  await page.opens();
  expect(target.getAttribute("aria-expanded")).toBe("true");
  expect(target.getAttribute("aria-controls")).toBe("menu-dropdown");
  const dropdown = page.get("dropdown");
  expect(dropdown.id).toBe("menu-dropdown");
  expect(dropdown.getAttribute("role")).toBe("dialog");
  expect(dropdown.getAttribute("aria-labelledby")).toBe("menu");
  expect(dropdown.getAttribute("tabindex")).toBe("-1");
});

test("withRoles false leaves neither an id, a role nor an ARIA attribute on the target and the dropdown", async () => {
  using bare = basic({ withRoles: false, defaultOpened: true });
  await bare.opens();
  await bare.opens();
  expect(
    bare
      .get("target")
      .getAttributeNames()
      .filter((name) => name === "id" || name.startsWith("aria-")),
  ).toEqual([]);
  expect(
    bare
      .get("dropdown")
      .getAttributeNames()
      .filter((name) => ["id", "role", "tabindex"].includes(name) || name.startsWith("aria-")),
  ).toEqual([]);
});

test("a press outside dismisses, with onChange, onDismiss and onClose called in that order", async () => {
  const log = logged();
  using page = basic({ defaultOpened: true, ...listeners(log) });
  await page.opens();
  outside();
  await page.closes();
  expect(log.said).toEqual(["change:false", "dismiss", "close"]);
  outside();
  flush();
  expect(log.said).toHaveLength(3);
});

test("clickOutsideEvents can be a list held in a store", async () => {
  const [held] = createStore({ defaultOpened: true, clickOutsideEvents: ["mousedown" as const] });
  using page = basic(held);
  await page.opens();
  outside();
  await page.closes();
});

test("Escape closes from inside the dropdown and gives focus back, and leaves it open on the target", async () => {
  const log = logged();
  using page = basic(listeners(log));
  await userEvent.click(page.get("target"));
  await page.opens();
  await userEvent.keyboard("{Escape}");
  expect(page.isOpen()).toBe(true);
  page.get("input").focus();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  expect(document.activeElement).toBe(page.get("target"));
  expect(log.said).toEqual(["change:true", "open", "change:false", "dismiss", "close"]);
});

test("a handler that moves the focus as Escape closes the dropdown keeps it there", async () => {
  const next = document.createElement("button");
  document.body.append(next);
  using page = basic({ onDismiss: () => next.focus() });
  await userEvent.click(page.get("target"));
  await page.opens();
  page.get("input").focus();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  expect(document.activeElement).toBe(next);
  next.remove();
});

test("Tab leaves the target for the page, and reaches a portaled dropdown last", async () => {
  using page = basic();
  await userEvent.click(page.get("target"));
  await page.opens();
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(page.get("after"));
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(page.get("input"));
  expect(page.isOpen()).toBe(true);
});

test("trapFocus moves focus in, also into a Popover that mounts open, and keeps Tab there", async () => {
  using page = basic({ defaultOpened: true, trapFocus: true });
  await page.opens();
  await expect.poll(() => document.activeElement).toBe(page.get("input"));
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(page.get("input"));
});

test("a controlled Popover asks and does not move by itself", async () => {
  const log = logged();
  using page = basic({ opened: true, ...listeners(log) });
  await page.opens();
  await userEvent.click(page.get("target"));
  outside();
  flush();
  expect(page.isOpen()).toBe(true);
  expect(log.said).toEqual(["change:false", "dismiss"]);
  page.setProps({ opened: false });
  await page.closes();
  expect(log.said).toEqual(["change:false", "dismiss", "close"]);
});

test("a press in the portaled dropdown of a nested Popover closes both", async () => {
  using page = shown(() => (
    <Popover defaultOpened>
      <Popover.Target>
        <button type="button">Outer</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="outer">
        <Popover defaultOpened>
          <Popover.Target>
            <button type="button">Inner</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="inner">
            <p data-testid="text">Text</p>
          </Popover.Dropdown>
        </Popover>
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("inner")?.matches(":popover-open")).toBe(true);
  await userEvent.click(page.get("text"));
  await expect.poll(() => [page.find("outer"), page.find("inner")]).toEqual([null, null]);
});

function inModal(portaled: boolean) {
  const log = logged();
  const [opened, setOpened] = createSignal(true);
  const page = shown(() => (
    <Modal
      label="Modal"
      opened={opened()}
      onClose={() => {
        log.said.push("modal");
        setOpened(false);
      }}
    >
      <Popover defaultOpened withinPortal={portaled} onDismiss={log.say("popover")}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <input aria-label="Name" data-testid="input" />
        </Popover.Dropdown>
      </Popover>
    </Modal>
  ));
  return { ...page, log };
}

for (const portaled of [true, false]) {
  test(`Escape in a Popover ${portaled ? "in a portal" : "in place"} inside a Modal closes the Popover alone, and the next one the Modal`, async () => {
    using page = inModal(portaled);
    await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
    page.get("input").focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.find("dropdown")).toBe(null);
    expect(page.log.said).toEqual(["popover"]);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.log.said).toEqual(["popover", "modal"]);
  });

  test(`Escape in a Modal ${portaled ? "in a portal" : "in place"} inside the dropdown of a Popover asks the Modal alone`, async () => {
    const log = logged();
    using page = shown(() => (
      <Popover defaultOpened onDismiss={log.say("popover")}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <Modal label="Modal" opened withinPortal={portaled} onClose={log.say("modal")}>
            <input aria-label="Name" data-testid="input" />
          </Modal>
        </Popover.Dropdown>
      </Popover>
    ));
    await expect.poll(() => page.find("input")?.checkVisibility()).toBe(true);
    page.get("input").focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => log.said).toEqual(["modal"]);
    expect(page.find("dropdown")?.matches(":popover-open")).toBe(true);
  });
}

test("a function child is given the props, and an element child keeps its own class, attributes and handler", async () => {
  const log = logged();
  using page = shown(() => (
    <>
      <Popover id="one">
        <Popover.Target class="ours" data-extra="yes">
          {(target) => (
            <button {...target} data-testid="function" type="button">
              One
            </button>
          )}
        </Popover.Target>
        <Popover.Dropdown data-testid="first">First</Popover.Dropdown>
      </Popover>
      <Popover id="two">
        <Popover.Target class="ours" data-extra="yes">
          <button class="theirs" data-testid="element" onClick={log.say("click")} type="button">
            Two
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="second">Second</Popover.Dropdown>
      </Popover>
    </>
  ));
  for (const name of ["function", "element"]) {
    await expect.poll(() => page.get(name).getAttribute("aria-haspopup")).toBe("dialog");
    expect(page.get(name).classList.contains("ours")).toBe(true);
    expect(page.get(name).dataset.extra).toBe("yes");
  }
  expect(page.get("element").classList.contains("theirs")).toBe(true);
  await userEvent.click(page.get("function"));
  await expect.poll(() => page.find("first")?.matches(":popover-open")).toBe(true);
  await userEvent.click(page.get("element"));
  await expect.poll(() => page.find("second")?.matches(":popover-open")).toBe(true);
  expect(log.said).toEqual(["click"]);
});

function refusalOf(view: () => unknown): string {
  using page = shown(() => (
    <Errored fallback={(error) => <output>{String(error())}</output>}>{view() as never}</Errored>
  ));
  return page.host.textContent;
}

test("Popover.Target refuses children it cannot give its props to, and a place outside Popover", () => {
  for (const children of ["text", 7, [<b>one</b>, <b>two</b>]]) {
    expect(
      refusalOf(() => (
        <Popover>
          <Popover.Target>{children}</Popover.Target>
        </Popover>
      )),
    ).toContain("Popover.Target takes one element");
  }
  expect(refusalOf(() => <Popover.Target>{<b>one</b>}</Popover.Target>)).toContain(
    "Popover.Target must be rendered inside Popover.",
  );
  expect(refusalOf(() => <Popover.Dropdown>one</Popover.Dropdown>)).toContain(
    "Popover.Dropdown must be rendered inside Popover.",
  );
});

test("the dropdown keeps the side it opened on, chooses again at the next opening, and follows its room with preventPositionChangeWhenVisible false", async () => {
  const high = window.innerHeight - 100;
  for (const kept of [true, false]) {
    const seen: string[] = [];
    using page = basic(
      { preventPositionChangeWhenVisible: kept, onPositionChange: (at) => void seen.push(at) },
      { left: 150, top: high },
    );
    await userEvent.click(page.get("target"));
    await page.opens();
    await expect.poll(() => page.get("dropdown").dataset.position).toBe("top");
    expect(seen).toEqual(["top"]);
    await framesDrawn(4);
    const box = page.get("target").parentElement as HTMLElement;
    box.style.top = "10px";
    if (kept) {
      await framesDrawn(6);
      expect(page.get("dropdown").dataset.position).toBe("top");
      await userEvent.click(page.get("target"));
      await page.closes();
      await userEvent.click(page.get("target"));
    }
    await expect.poll(() => page.get("dropdown").dataset.position).toBe("bottom");
    expect(seen).toEqual(["top", "bottom"]);
  }
});

test("flip and shift are switched apart, and shift stops 5 pixels from the edge", async () => {
  using shifted = basic({ defaultOpened: true }, { left: 2, top: 200 });
  await shifted.opens();
  expect((await atRest(shifted.get("dropdown"))).left).toBeCloseTo(5, 0);
  shifted.setProps({ middlewares: { shift: false } });
  await expect.poll(() => shifted.get("dropdown").getBoundingClientRect().left).toBeLessThan(0);
});

test("the open dropdown is hidden while its target is out of view", async () => {
  using page = shown(() => (
    <div data-testid="box" style={{ height: "200px", overflow: "auto" }}>
      <Popover defaultOpened>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">Text</Popover.Dropdown>
      </Popover>
      <div style={{ height: "900px" }} />
    </div>
  ));
  const seen = () => page.find("dropdown")?.checkVisibility();
  await expect.poll(seen).toBe(true);
  page.get("box").scrollTop = 500;
  await expect.poll(seen).toBe(false);
  page.get("box").scrollTop = 0;
  await expect.poll(seen).toBe(true);
});

test("a press right after the page scrolled to its target shows the dropdown at once and moves focus in", async () => {
  using page = shown(() => (
    <div data-testid="scroller" style={{ height: "300px", overflow: "auto" }}>
      <div style={{ height: "900px" }} />
      <Popover trapFocus withinPortal={false} transitionProps={{ duration: 0 }}>
        <Popover.Target>
          <button data-testid="target" type="button">
            Open
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <button data-testid="inside" type="button">
            Inside
          </button>
        </Popover.Dropdown>
      </Popover>
    </div>
  ));
  await framesDrawn(3);
  page.get("scroller").scrollTop = 900;
  page.get("target").click();
  await expect.poll(() => document.activeElement?.textContent).toBe("Inside");
});

function openedFromAfar(
  dropdownOf: (opened: () => boolean, target: () => JSX.Element) => JSX.Element,
  above: (opened: boolean) => string,
  target: () => JSX.Element = () => <button type="button">Open</button>,
) {
  const [opened, setOpened] = createSignal(false);
  const page = shown(() => (
    <>
      <button data-testid="far" type="button" onClick={() => setOpened(true)}>
        Far
      </button>
      <div data-testid="scroller" style={{ height: "300px", overflow: "auto" }}>
        <div style={{ height: above(opened()) }} />
        {dropdownOf(opened, target)}
        <div style={{ height: "900px" }} />
      </div>
    </>
  ));
  return {
    page,
    open: async () => {
      await framesDrawn(3);
      page.get("far").focus();
      page.get("far").click();
      await framesDrawn(6);
    },
    display: () => getComputedStyle(page.get("dropdown")).display,
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

const trapping = (
  props: Partial<PopoverProps>,
  target: () => JSX.Element,
  inside: () => JSX.Element = () => <button type="button">Inside</button>,
) => (
  <Popover trapFocus withinPortal={false} transitionProps={{ duration: 0 }} {...props}>
    <Popover.Target>{target()}</Popover.Target>
    <Popover.Dropdown data-testid="dropdown">{inside()}</Popover.Dropdown>
  </Popover>
);

const openedByTheApp = (opened: () => boolean, target: () => JSX.Element) =>
  trapping(
    {
      get opened() {
        return opened();
      },
    },
    target,
  );
const mountedOpen = (opened: () => boolean, target: () => JSX.Element) => (
  <Show when={opened()}>{trapping({ defaultOpened: true }, target)}</Show>
);

test.for([
  ["that the app opens", openedByTheApp],
  ["that is open as it comes", mountedOpen],
] as const)(
  "a dropdown %s while its target is out of view stays hidden and leaves the focus where it was",
  async ([, dropdownOf]) => {
    using far = openedFromAfar(dropdownOf, () => "900px");
    await far.open();
    expect(document.activeElement?.textContent).toBe("Far");
    expect(far.display()).toBe("none");
    far.page.get("scroller").scrollTop = 900;
    await expect.poll(far.display).not.toBe("none");
  },
);

test("a dropdown opened while its target is out of view opens on the side it asks for", async () => {
  const positions: string[] = [];
  using far = openedFromAfar(
    (opened, target) =>
      trapping(
        {
          get opened() {
            return opened();
          },
          onPositionChange: (position) => positions.push(position),
        },
        target,
      ),
    () => "900px",
  );
  await far.open();
  expect(far.display()).toBe("none");
  far.page.get("scroller").scrollTop = 850;
  await expect.poll(far.display).not.toBe("none");
  await framesDrawn(3);
  expect(far.page.get("dropdown").dataset.position).toBe("bottom");
  expect(positions).toEqual([]);
});

test("a field that focuses itself leaves the focus where it was while its target is out of view", async () => {
  using far = openedFromAfar(
    (opened, target) =>
      trapping(
        {
          get opened() {
            return opened();
          },
        },
        target,
        () => <input aria-label="Name" autofocus />,
      ),
    () => "900px",
  );
  await far.open();
  expect(document.activeElement?.textContent).toBe("Far");
});

test("a dropdown shows where nothing can tell that its target is out of view", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  onTestFinished(() => {
    vi.unstubAllGlobals();
  });
  using far = openedFromAfar(openedByTheApp, () => "900px");
  await far.open();
  expect(far.display()).not.toBe("none");
});

test("a dropdown whose target is not drawn stays hidden and leaves the focus where it was", async () => {
  using far = openedFromAfar(
    openedByTheApp,
    () => "0px",
    () => (
      <button type="button" style={{ display: "none" }}>
        Open
      </button>
    ),
  );
  await far.open();
  expect(document.activeElement?.textContent).toBe("Far");
  expect(far.display()).toBe("none");
});

const inAPanel = (opened: () => boolean, target: () => JSX.Element) => (
  <div hidden={!opened()}>{openedByTheApp(opened, target)}</div>
);

test.for([
  ["scrolls its target into view", openedByTheApp, (opened: boolean) => (opened ? "0px" : "900px")],
  ["shows the panel of its target", inAPanel, () => "0px"],
] as const)(
  "a dropdown that opens in the update that %s shows and takes the focus",
  async ([, dropdownOf, above]) => {
    using far = openedFromAfar(dropdownOf, above);
    await far.open();
    await expect.poll(() => document.activeElement?.textContent).toBe("Inside");
    expect(far.display()).not.toBe("none");
  },
);

test("a target beside a box that cuts off only what is above and below it counts as in view", async () => {
  using far = openedFromAfar(
    (opened, target) => (
      <div style={{ position: "relative", width: "100px", "overflow-y": "clip" }}>
        <div style={{ position: "absolute", left: "150px" }}>{openedByTheApp(opened, target)}</div>
        <div style={{ height: "60px" }} />
      </div>
    ),
    () => "0px",
  );
  await far.open();
  await expect.poll(() => document.activeElement?.textContent).toBe("Inside");
});

test("the overlay covers the page under the dropdown, takes its props, and fades with the Popover", async () => {
  using page = basic({
    defaultOpened: true,
    withOverlay: true,
    overlayProps: {
      class: "shade",
      color: "red",
      "data-testid": "overlay",
    },
  });
  await page.opens();
  const overlay = page.get("overlay");
  expect(overlay.classList.contains("shade")).toBe(true);
  expect(overlay.getBoundingClientRect().height).toBe(window.innerHeight);
  expect(getComputedStyle(overlay).zIndex).toBe("200");
  await userEvent.click(overlay, { position: { x: 5, y: 5 } });
  await page.closes();
  await expect.poll(() => page.find("overlay")).toBe(null);
});

test("keepMounted keeps the content, hidden, and keepMountedMode display-none hides it by its style too", async () => {
  using page = basic({ keepMounted: true });
  await expect.poll(() => page.find("dropdown")).not.toBe(null);
  expect(page.get("dropdown").checkVisibility()).toBe(false);
  expect(page.get("dropdown").style.display).toBe("");
  page.setProps({ keepMountedMode: "display-none" });
  expect(page.get("dropdown").style.display).toBe("none");
  await userEvent.click(page.get("target"));
  await page.opens();
  expect(page.get("dropdown").checkVisibility()).toBe(true);
  const { top } = await atRest(page.get("dropdown"));
  expect(top - page.get("target").getBoundingClientRect().bottom).toBeCloseTo(8, 0);
});

test("each transition end calls the callback of transitionProps, then the prop, once", async () => {
  const log = logged();
  using page = basic({
    transitionProps: { duration: 40, onEntered: log.say("entered"), onExited: log.say("exited") },
    onEnterTransitionEnd: log.say("enter end"),
    onExitTransitionEnd: log.say("exit end"),
  });
  await userEvent.click(page.get("target"));
  await expect.poll(() => log.said).toEqual(["entered", "enter end"]);
  await userEvent.click(page.get("target"));
  await expect.poll(() => log.said).toEqual(["entered", "enter end", "exited", "exit end"]);
});

test("a callback that throws does not stop the ones after it", async () => {
  const log = logged();
  using page = basic({
    defaultOpened: true,
    ...listeners(log),
    onChange: () => {
      throw new Error("from onChange");
    },
  });
  await page.opens();
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(String(event.error));
  };
  window.addEventListener("error", hear);
  outside();
  window.removeEventListener("error", hear);
  await page.closes();
  expect(log.said).toEqual(["dismiss", "close"]);
  expect(thrown).toEqual(["Error: from onChange"]);
});

test("a disabled Popover shows no dropdown and its target does nothing", async () => {
  const log = logged();
  using page = basic({ disabled: true, defaultOpened: true, ...listeners(log) });
  await framesDrawn(3);
  expect(page.find("dropdown")).toBe(null);
  await userEvent.click(page.get("target"));
  expect(log.said).toEqual([]);
  page.setProps({ disabled: false });
  await page.opens();
});

const reloads = {
  "in the same tick": () => undefined,
  "after a microtask": () => Promise.resolve(),
  "after a flush": () => flush(),
} as const;

for (const [when, wait] of Object.entries(reloads)) {
  for (const change of ["opens", "gains its arrow", "gains its overlay"] as const) {
    test(`a Popover that ${change} and whose content loads again ${when} still closes`, async () => {
      const [opened, setOpened] = createSignal(change !== "opens");
      const [changed, setChanged] = createSignal(false);
      const [user, setUser] = createSignal(1);
      const Name = () => {
        const name = createMemo(() =>
          user() === 1 ? Promise.resolve("Aya") : new Promise<string>(() => undefined),
        );
        return <p>{name()}</p>;
      };
      using page = shown(() => (
        <Popover
          opened={opened()}
          withArrow={change === "gains its arrow" && changed()}
          withOverlay={change === "gains its overlay" && changed()}
          keepMounted
        >
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <Loading fallback="...">
              <Name />
            </Loading>
          </Popover.Dropdown>
        </Popover>
      ));
      const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
      await expect.poll(() => page.get("dropdown").textContent).toContain("Aya");
      setOpened(true);
      setChanged(true);
      await wait();
      setUser(2);
      await expect.poll(isOpen).toBe(true);
      await framesDrawn(3);
      setOpened(false);
      await expect.poll(isOpen).toBe(false);
    });
  }
}

test("a Popover whose option is loading waits for it under Loading, then works", async () => {
  let answer: (position: "top") => void = () => undefined;
  const Page = () => {
    const position = createMemo(() => new Promise<"top">((resolve) => void (answer = resolve)));
    return (
      <Popover defaultOpened position={position()}>
        <Popover.Target>
          <button data-testid="target" style={{ "margin-top": "200px" }} type="button">
            Target
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
      </Popover>
    );
  };
  using page = shown(() => (
    <Loading fallback={<i data-testid="waiting" />}>
      <Page />
    </Loading>
  ));
  expect(page.find("waiting")).not.toBeNull();
  answer("top");
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  await expect.poll(() => page.get("dropdown").dataset.position).toBe("top");
  expect(page.find("waiting")).toBeNull();
});

test("a Popover that leaves the page while it moves calls nothing and reads no option after", async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true, toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
  const log = logged();
  let gone = false;
  const readLate: string[] = [];
  const watched = new Proxy<PopoverProps>(
    { defaultOpened: false, ...listeners(log), onEnterTransitionEnd: log.say("entered") },
    {
      get(props, name, receiver) {
        if (gone) readLate.push(String(name));
        return Reflect.get(props, name, receiver) as unknown;
      },
    },
  );
  const page = basic(watched);
  const target = page.get("target");
  await userEvent.click(target);
  await page.opens();
  const before = [...log.said];
  page[Symbol.dispose]();
  gone = true;
  target.click();
  outside();
  await userEvent.keyboard("{Escape}");
  await vi.advanceTimersByTimeAsync(300);
  expect(log.said).toEqual(before);
  expect(readLate).toEqual([]);
});

test("the target names the dropdown by an id of the dropdown's own", async () => {
  using page = shown(() => (
    <Popover defaultOpened>
      <Popover.Target>
        <button data-testid="target" type="button">
          Target
        </button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown" id="mine" />
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")?.id).toBe("mine");
  await expect.poll(() => page.get("target").getAttribute("aria-controls")).toBe("mine");
});

test("a finger put down outside dismisses, and one in the dropdown does not", async () => {
  using page = basic({ defaultOpened: true });
  await page.opens();
  const touch = () => new Event("touchstart", { bubbles: true });
  page.get("input").dispatchEvent(touch());
  flush();
  expect(page.isOpen()).toBe(true);
  document.documentElement.dispatchEvent(touch());
  await page.closes();
});

test("onPositionChange tells a position given while the dropdown was closed as it opens there", async () => {
  const log = logged();
  using page = basic({ onPositionChange: (at) => void log.said.push(at) });
  page.setProps({ position: "right" });
  expect(log.said).toEqual([]);
  await userEvent.click(page.get("target"));
  await page.opens();
  await expect.poll(() => log.said).toEqual(["right"]);
});

const longerThanTheTest = 60_000;

test("a closing that cuts the enter transition short calls nothing for it, in a Popover and in a Modal", async () => {
  const log = logged();
  const [opened, setOpened] = createSignal(false);
  const transitionProps = {
    duration: longerThanTheTest,
    exitDuration: 30,
    onEntered: log.say("entered"),
    onExited: log.say("exited"),
  };
  for (const layer of ["Popover", "Modal"]) {
    log.said.length = 0;
    const ends = {
      onEnterTransitionEnd: log.say("enter end"),
      onExitTransitionEnd: log.say("exit end"),
    };
    using page = shown(() =>
      layer === "Popover" ? (
        <Popover opened={opened()} transitionProps={transitionProps} {...ends}>
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="layer">Content</Popover.Dropdown>
        </Popover>
      ) : (
        <Modal
          label="Modal"
          opened={opened()}
          onClose={() => undefined}
          transitionProps={transitionProps}
          {...ends}
        >
          <p data-testid="layer">Content</p>
        </Modal>
      ),
    );
    setOpened(true);
    await expect.poll(() => page.find("layer")?.checkVisibility()).toBe(true);
    await framesDrawn(6);
    setOpened(false);
    await expect.poll(() => page.find("layer")).toBe(null);
    await expect
      .poll(() => log.said)
      .toEqual(layer === "Popover" ? ["exited", "exit end"] : ["exit end", "exited"]);
  }
});

const scaledDown = {
  in: { opacity: "1", transform: "scale(1)" },
  out: { opacity: "0", transform: "scale(0.1)" },
  transitionProperty: "opacity, transform",
} as const;
const movedPropertyCount = scaledDown.transitionProperty.split(",").length;
const rounding = 0.01;

const holdAt = (animations: readonly Animation[], part: number) => {
  for (const animation of animations) {
    animation.pause();
    animation.currentTime = part * Number(animation.effect?.getComputedTiming().endTime);
  }
};

const finish = (animations: readonly Animation[]) => {
  for (const animation of animations) animation.finish();
};

for (const layer of ["Popover", "kept Popover", "Popover kept in place", "Modal"] as const) {
  test(`a ${layer} opened again while it leaves goes on from where it is, and the next opening starts from the beginning`, async () => {
    const [opened, setOpened] = createSignal(false);
    const [updates, setUpdates] = createSignal(0);
    const transitionProps = {
      transition: scaledDown,
      duration: longerThanTheTest,
      timingFunction: "linear",
    } as const;
    using page = shown(() =>
      layer === "Modal" ? (
        <Modal.Root
          opened={opened()}
          onClose={() => undefined}
          transitionProps={transitionProps}
          withinPortal={false}
        >
          <Modal.Content aria-label="Modal" data-testid="layer">
            Content
          </Modal.Content>
        </Modal.Root>
      ) : (
        <Popover
          disabled={updates() > 2}
          keepMounted={layer !== "Popover"}
          opened={opened()}
          transitionProps={transitionProps}
          withinPortal={layer !== "Popover kept in place"}
        >
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="layer">Content</Popover.Dropdown>
        </Popover>
      ),
    );
    const now = () => {
      const { opacity, transform } = getComputedStyle(page.get("layer"));
      return [Number(opacity), new DOMMatrix(transform).a] as const;
    };
    const isShown = () => page.find("layer")?.checkVisibility() === true;
    const moves = async () => {
      await expect.poll(() => page.get("layer").getAnimations().length).toBe(movedPropertyCount);
      return page.get("layer").getAnimations();
    };
    for (const round of [1, 2]) {
      setOpened(true);
      await expect.poll(isShown).toBe(true);
      const entering = await moves();
      holdAt(entering, 0);
      expect(now()[0], `the start of opening ${round}`).toBe(0);
      finish(entering);
      await expect.poll(() => now()[0]).toBe(1);
      setOpened(false);
      holdAt(await moves(), 0.35);
      setUpdates(round);
      flush();
      const before = now();
      expect(before[0], "the opacity it leaves with").toBeCloseTo(0.65);
      setOpened(true);
      flush();
      let last = before;
      const goesOn = () => {
        const next = now();
        expect(next[0], "the opacity falls no further").toBeGreaterThan(last[0] - rounding);
        expect(next[1], "the scale falls no further").toBeGreaterThan(last[1] - rounding);
        last = next;
      };
      for (let frame = 0; frame < 10; frame += 1) {
        goesOn();
        await framesDrawn(1);
      }
      await expect.poll(() => page.get("layer").hasAttribute("data-starting-style")).toBe(false);
      const returning = await moves();
      for (let step = 0; step <= 10; step += 1) {
        holdAt(returning, step / 10);
        goesOn();
      }
      finish(returning);
      await expect.poll(() => now()[0]).toBe(1);
      setOpened(false);
      finish(await moves());
      await expect.poll(isShown).toBe(false);
    }
  });
}

const transitionNames = Object.keys({
  fade: true,
  "fade-up": true,
  "fade-down": true,
  "fade-left": true,
  "fade-right": true,
  scale: true,
  "scale-y": true,
  "scale-x": true,
  "skew-up": true,
  "skew-down": true,
  "rotate-left": true,
  "rotate-right": true,
  "slide-down": true,
  "slide-up": true,
  "slide-left": true,
  "slide-right": true,
  pop: true,
  "pop-bottom-left": true,
  "pop-bottom-right": true,
  "pop-top-left": true,
  "pop-top-right": true,
} satisfies Record<TransitionName, true>) as TransitionName[];

test("a Popover closed again while it comes back leaves smoothly in every transition", async () => {
  const [opened, setOpened] = createSignal(false);
  using page = shown(() =>
    transitionNames.map((transition) => (
      <Popover
        opened={opened()}
        transitionProps={{ transition, duration: longerThanTheTest, timingFunction: "linear" }}
      >
        <Popover.Target>
          <button type="button">{transition}</button>
        </Popover.Target>
        <Popover.Dropdown data-testid={transition}>Content</Popover.Dropdown>
      </Popover>
    )),
  );
  const look = (name: TransitionName) => {
    const { opacity, transform } = getComputedStyle(page.get(name));
    const { a, b, c, d, e, f } = new DOMMatrix(transform);
    return [Number(opacity), a, b, c, d, e / 100, f / 100];
  };
  const looks = () => new Map(transitionNames.map((name) => [name, look(name)]));
  const moves = () => transitionNames.map((name) => page.get(name).getAnimations());
  const allMove = async () => {
    await expect.poll(() => moves().every((animations) => animations.length > 0)).toBe(true);
    return moves().flat();
  };
  setOpened(true);
  await expect.poll(() => page.find("pop")).not.toBe(null);
  finish(await allMove());
  setOpened(false);
  holdAt(await allMove(), 0.35);
  setOpened(true);
  await expect
    .poll(() => transitionNames.some((name) => page.get(name).hasAttribute("data-ending-style")))
    .toBe(false);
  await expect
    .poll(() => transitionNames.some((name) => page.get(name).hasAttribute("data-starting-style")))
    .toBe(false);
  holdAt(await allMove(), 0.5);
  let last = looks();
  setOpened(false);
  flush();
  for (let step = 0; step <= 10; step += 1) {
    holdAt(moves().flat(), step / 10);
    const next = looks();
    for (const [name, values] of next) {
      const moved = Math.max(
        ...values.map((value, part) => Math.abs(value - Number(last.get(name)?.[part]))),
      );
      expect(moved, `how far ${name} moves in step ${step}`).toBeLessThan(0.2);
    }
    last = next;
  }
  expect(last.get("pop")?.[0], "the opacity at the end").toBeCloseTo(0);
});

test("with a duration of 0 each transition end is told before onOpen and onClose", async () => {
  const log = logged();
  using page = basic({
    ...listeners(log),
    transitionProps: { duration: 0 },
    onEnterTransitionEnd: log.say("enter end"),
    onExitTransitionEnd: log.say("exit end"),
  });
  await userEvent.click(page.get("target"));
  await page.opens();
  await framesDrawn(6);
  expect(log.said).toEqual(["change:true", "enter end", "open"]);
  await userEvent.click(page.get("target"));
  await page.closes();
  await framesDrawn(6);
  expect(log.said.slice(3)).toEqual(["change:false", "exit end", "close"]);
});

test("with a duration of 0 the dropdown is visible before the browser draws its next frame", async () => {
  using page = basic({ transitionProps: { duration: 0 } });
  using _noFrames = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(1);
  page.get("target").click();
  await page.opens();
  expect(getComputedStyle(page.get("dropdown")).opacity).toBe("1");
});

const escapeHeard = {
  "stops its propagation": (event) => event.stopPropagation(),
  "prevents its default": (event) => event.preventDefault(),
  "does both": (event) => {
    event.preventDefault();
    event.stopPropagation();
  },
} as const satisfies Readonly<Record<string, (event: KeyboardEvent) => void>>;

test.for(Object.entries(escapeHeard))(
  "Escape in a field whose handler %s closes the dropdown around the field alone",
  async ([, hears]) => {
    const log = logged();
    using page = shown(() => (
      <Popover defaultOpened onDismiss={log.say("outer")}>
        <Popover.Target>
          <button type="button">Outer</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="outer">
          <Popover defaultOpened withinPortal={false} onDismiss={log.say("inner")}>
            <Popover.Target>
              <button type="button">Inner</button>
            </Popover.Target>
            <Popover.Dropdown data-testid="inner">
              <input
                aria-label="Name"
                data-testid="input"
                ref={(field) => {
                  field.addEventListener("keydown", hears);
                }}
              />
            </Popover.Dropdown>
          </Popover>
        </Popover.Dropdown>
      </Popover>
    ));
    const isOpen = (name: string) => page.find(name)?.matches(":popover-open") === true;
    await expect.poll(() => isOpen("inner")).toBe(true);
    page.get("input").focus();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => isOpen("inner")).toBe(false);
    expect(isOpen("outer")).toBe(true);
    expect(log.said).toEqual(["inner"]);
  },
);

test("the overlay of a Popover inside a Modal covers the Modal under the dropdown with no border, and a press on it closes the Popover alone", async () => {
  const log = logged();
  using page = shown(() => (
    <Modal label="Modal" opened onClose={log.say("modal")}>
      <Popover
        defaultOpened
        withOverlay
        overlayProps={{ "data-testid": "overlay" }}
        onDismiss={log.say("popover")}
      >
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="dropdown">
          <input aria-label="Name" data-testid="input" />
        </Popover.Dropdown>
      </Popover>
    </Modal>
  ));
  await expect.poll(() => page.find("overlay")?.matches(":popover-open")).toBe(true);
  await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
  const overlay = page.get("overlay");
  const box = overlay.getBoundingClientRect();
  expect([box.x, box.y, box.width, box.height]).toEqual([
    0,
    0,
    document.documentElement.clientWidth,
    window.innerHeight,
  ]);
  expect(getComputedStyle(overlay).borderWidth).toBe("0px");
  expect(document.elementFromPoint(5, 5)).toBe(overlay);
  const field = page.get("input").getBoundingClientRect();
  expect(document.elementFromPoint(field.x + 5, field.y + 5)).toBe(page.get("input"));
  await userEvent.click(overlay, { position: { x: 5, y: 5 } });
  await expect.poll(() => page.find("dropdown")).toBe(null);
  expect(log.said).toEqual(["popover"]);
});

test("a kept dropdown with keepMountedMode display-none leaves with its exit transition, which ends after onChange and onClose", async () => {
  const log = logged();
  using page = basic({
    ...listeners(log),
    keepMounted: true,
    keepMountedMode: "display-none",
    transitionProps: { duration: endsByHand },
    onExitTransitionEnd: log.say("exit end"),
  });
  await userEvent.click(page.get("target"));
  await page.opens();
  await ended(page.get("dropdown"));
  await userEvent.click(page.get("target"));
  await heldPartway(page.get("dropdown"));
  expect(page.get("dropdown").checkVisibility()).toBe(true);
  await ended(page.get("dropdown"));
  await expect.poll(() => page.get("dropdown").style.display).toBe("none");
  expect(log.said).toEqual(["change:true", "open", "change:false", "close", "exit end"]);
});

for (const trapFocus of [false, true]) {
  test(`returnFocus gives focus back to the target after a press on the blank page, and leaves it on a button pressed instead, with trapFocus ${trapFocus}`, async () => {
    using page = basic({ returnFocus: true, trapFocus });
    await userEvent.click(page.get("target"));
    await page.opens();
    page.get("input").focus();
    await userEvent.click(document.documentElement, { position: { x: 5, y: 400 } });
    await page.closes();
    await framesDrawn();
    expect(document.activeElement).toBe(page.get("target"));
    await userEvent.click(page.get("target"));
    await page.opens();
    page.get("input").focus();
    await userEvent.click(page.get("after"));
    await page.closes();
    await framesDrawn();
    expect(document.activeElement).toBe(page.get("after"));
  });
}

test("a press on the blank page that the app refuses to close for leaves focus where the press put it", async () => {
  using page = basic({ opened: true, returnFocus: true });
  await page.opens();
  page.get("input").focus();
  await userEvent.click(document.documentElement, { position: { x: 5, y: 400 } });
  await framesDrawn();
  expect(page.isOpen()).toBe(true);
  expect(document.activeElement).toBe(document.body);
});

test("disabled hides and shows an open dropdown without a word to the transition callbacks", async () => {
  const log = logged();
  using page = basic({
    onEnterTransitionEnd: log.say("enter end"),
    onExitTransitionEnd: log.say("exit end"),
  });
  await userEvent.click(page.get("target"));
  await expect.poll(() => log.said).toEqual(["enter end"]);
  page.setProps({ disabled: true });
  await expect.poll(() => page.find("dropdown")).toBe(null);
  page.setProps({ disabled: false });
  await page.opens();
  await atRest(page.get("dropdown"));
  expect(log.said).toEqual(["enter end"]);
  await userEvent.click(page.get("target"));
  await expect.poll(() => log.said).toEqual(["enter end", "exit end"]);
});

for (const closes of [true, false]) {
  test(`a press on the overlay of a Modal ${closes ? "closes" : "with closeOnClickOutside false closes"} the Popover inside it${closes ? ", then asks the Modal" : " alone"}`, async () => {
    const log = logged();
    using page = shown(() => (
      <Modal
        label="Modal"
        opened
        closeOnClickOutside={closes}
        overlayProps={{ "data-testid": "overlay" }}
        onClose={log.say("modal")}
      >
        <Popover defaultOpened {...listeners(log)}>
          <Popover.Target>
            <button type="button">Target</button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">Text</Popover.Dropdown>
        </Popover>
      </Modal>
    ));
    await expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true);
    await userEvent.click(page.get("overlay"), { position: { x: 5, y: 5 } });
    await expect.poll(() => page.find("dropdown")).toBe(null);
    expect(log.said).toEqual(["change:false", "dismiss", "close", ...(closes ? ["modal"] : [])]);
  });
}

function inAnOpenedModal(
  modal: Partial<ModalProps>,
  popover: Partial<PopoverProps>,
  onClose: () => void = () => {},
) {
  const [opened, setOpened] = createSignal(false);
  const page = shown(() => (
    <>
      <button data-testid="opener" type="button" onClick={() => setOpened(true)}>
        Open
      </button>
      <Modal
        label="Modal"
        overlayProps={{ "data-testid": "overlay" }}
        {...modal}
        opened={opened()}
        onClose={() => {
          onClose();
          setOpened(false);
        }}
      >
        <Popover {...popover}>
          <Popover.Target>
            <button data-testid="target" type="button">
              Target
            </button>
          </Popover.Target>
          <Popover.Dropdown data-testid="dropdown">
            <input aria-label="Name" data-testid="input" />
          </Popover.Dropdown>
        </Popover>
      </Modal>
    </>
  ));
  return {
    ...page,
    showsDropdown: () =>
      expect.poll(() => page.find("dropdown")?.matches(":popover-open")).toBe(true),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("a press on the overlay of a Modal gives focus back to what opened it, also from a Popover inside it", async () => {
  using page = inAnOpenedModal({}, {});
  await userEvent.click(page.get("opener"));
  await userEvent.click(page.get("target"));
  await page.showsDropdown();
  page.get("input").focus();
  await userEvent.click(page.get("overlay"), { position: { x: 5, y: 5 } });
  await expect.poll(() => page.find("dropdown")).toBe(null);
  await expect.poll(() => document.activeElement).toBe(page.get("opener"));
});

test("a Popover asks once for a press outside a Modal that leaves the page usable", async () => {
  const log = logged();
  using page = inAnOpenedModal(
    { trapFocus: false, lockScroll: false, withOverlay: false },
    { ...listeners(log), opened: true },
  );
  await userEvent.click(page.get("opener"));
  await page.showsDropdown();
  await userEvent.click(document.documentElement, { position: { x: 5, y: 400 } });
  await framesDrawn();
  expect(log.said).toEqual(["change:false", "dismiss"]);
});

test("a Modal is asked to close by a press on its overlay also when the Popover inside it throws", async () => {
  const failed = new Error("dismiss");
  const errors: unknown[] = [];
  const caught = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.error);
  };
  window.addEventListener("error", caught);
  onTestFinished(() => window.removeEventListener("error", caught));
  const onClose = vi.fn();
  using page = inAnOpenedModal(
    {},
    {
      onDismiss: () => {
        throw failed;
      },
    },
    onClose,
  );
  await userEvent.click(page.get("opener"));
  await userEvent.click(page.get("target"));
  await page.showsDropdown();
  await userEvent.click(page.get("overlay"), { position: { x: 5, y: 5 } });
  await expect.poll(() => onClose.mock.calls.length).toBe(1);
  expect(errors).toEqual([failed]);
});

test("a press on the overlay of a Modal in the dropdown of a Popover is outside both", async () => {
  const log = logged();
  using page = shown(() => (
    <Popover defaultOpened {...listeners(log)}>
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">
        <Modal
          label="Modal"
          opened
          overlayProps={{ "data-testid": "overlay" }}
          onClose={log.say("modal")}
        />
      </Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("overlay")?.checkVisibility()).toBe(true);
  await userEvent.click(page.get("overlay"), { position: { x: 5, y: 5 } });
  await expect.poll(() => log.said).toEqual(["change:false", "dismiss", "close", "modal"]);
});

const partsAtRest = (selector: string) =>
  [...document.querySelectorAll<HTMLElement>(selector)].map((part) => {
    const { opacity, transform } = getComputedStyle(part);
    return { opacity, transform, moves: part.getAnimations().length };
  });

const atItsLook = { opacity: "1", transform: "none", moves: 0 };

const turnsAboutACorner = {
  in: { transform: "none", "transform-origin": "0px 0px" },
  out: { transform: "none", "transform-origin": "9px 9px" },
  transitionProperty: "transform-origin",
} as const;

test("a Popover and a Modal that mount open are at their full look before the page draws a frame, and move when they open again", async () => {
  const drawsNoFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(0);
  onTestFinished(() => drawsNoFrame.mockRestore());
  const [opened, setOpened] = createSignal(true);
  using _page = shown(() => (
    <>
      <Popover opened={opened()} withinPortal={false}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown>Dropdown</Popover.Dropdown>
      </Popover>
      <Modal onClose={() => {}} opened={opened()} withinPortal={false}>
        Body
      </Modal>
    </>
  ));
  const parts = ".osechi-Popover-dropdown, .osechi-Modal-content, .osechi-Modal-overlay";
  await expect.poll(() => partsAtRest(parts)).toEqual([atItsLook, atItsLook, atItsLook]);
  drawsNoFrame.mockRestore();
  setOpened(false);
  await expect
    .poll(() => [...document.querySelectorAll(parts)].some((part) => part.checkVisibility()))
    .toBe(false);
  setOpened(true);
  await expect
    .poll(() => partsAtRest(parts).filter(({ moves }) => moves > 0), { interval: 5 })
    .toHaveLength(3);
});

test("a Popover and a Modal that mount open start at the origin of the in side of their transition", async () => {
  const drawsNoFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(0);
  onTestFinished(() => drawsNoFrame.mockRestore());
  const transitionProps = { transition: turnsAboutACorner };
  using _page = shown(() => (
    <>
      <Popover defaultOpened transitionProps={transitionProps} withinPortal={false}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <Popover.Dropdown>Dropdown</Popover.Dropdown>
      </Popover>
      <Modal onClose={() => {}} opened transitionProps={transitionProps} withinPortal={false}>
        Body
      </Modal>
    </>
  ));
  const layers = () => [
    ...document.querySelectorAll(".osechi-Popover-dropdown, .osechi-Modal-content"),
  ];
  await expect
    .poll(() => layers().map((layer) => getComputedStyle(layer).transformOrigin))
    .toEqual(["0px 0px", "0px 0px"]);
});

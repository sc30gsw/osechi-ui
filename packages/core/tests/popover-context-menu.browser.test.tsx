import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
import { library, listeners, logged, shown } from "#/tests/popover-pages.tsx";
import type { PopoverContextMenuProps, PopoverProps } from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Box, Popover, Modal } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

type Given = {
  readonly popover?: Partial<PopoverProps>;
  readonly menu?: Partial<PopoverContextMenuProps>;
  readonly area?: JSX.HTMLAttributes<HTMLDivElement>;
  readonly beside?: () => JSX.Element;
};

const place = { position: "fixed", left: "50px", top: "50px", width: "200px", height: "200px" };

function menuOf({ popover, menu, area, beside }: Given = {}) {
  const page = shown(() => (
    <>
      <Popover transitionProps={{ duration: 0 }} {...popover}>
        {beside?.()}
        <Popover.ContextMenu {...menu}>
          <div {...area} data-testid="area" style={place as JSX.CSSProperties}>
            Area
          </div>
        </Popover.ContextMenu>
        <Popover.Dropdown aria-label="Actions" data-testid="dropdown">
          <div style={{ width: "80px", height: "40px" }}>
            <button type="button">Rename</button>
          </div>
        </Popover.Dropdown>
      </Popover>
      <button data-testid="after" type="button">
        After
      </button>
    </>
  ));
  const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
  return {
    ...page,
    isOpen,
    opens: () => expect.poll(isOpen).toBe(true),
    closes: () => expect.poll(isOpen).toBe(false),
    isAt: (x: number, y: number) =>
      expect
        .poll(() => {
          const { left, width, top } = page.get("dropdown").getBoundingClientRect();
          return [Math.round(left + width / 2), Math.round(top)];
        })
        .toEqual([x, y + 8]),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

function mouse(on: HTMLElement, type: string, button: number, at: readonly [number, number]) {
  const [clientX, clientY] = at;
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    button,
    clientX,
    clientY,
  });
  on.dispatchEvent(event);
  flush();
  return event;
}

function rightClick(on: HTMLElement, at: readonly [number, number]) {
  mouse(on, "mousedown", 2, at);
  return mouse(on, "contextmenu", 2, at);
}

type Point = readonly [number, number];

function finger(on: HTMLElement, type: string, at: Point, heldElsewhere: readonly Point[] = []) {
  const touchAt = ([clientX, clientY]: Point, identifier: number, target: HTMLElement) => ({
    clientX,
    clientY,
    pageX: clientX,
    pageY: clientY,
    identifier,
    target,
  });
  const event = new Event(type, { bubbles: true, cancelable: true });
  const touches = [touchAt(at, 1, on)];
  const others = heldElsewhere.map((place, index) => touchAt(place, index + 2, document.body));
  Object.assign(event, {
    touches: type === "touchend" ? others : [...others, ...touches],
    changedTouches: touches,
    targetTouches: type === "touchend" ? [] : touches,
  });
  on.dispatchEvent(event);
  flush();
  return event;
}

function holdingTheClock() {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  return {
    passes: (milliseconds: number) => {
      vi.advanceTimersByTime(milliseconds);
      flush();
    },
    [Symbol.dispose]: () => void vi.useRealTimers(),
  };
}

test("a second right click moves the open Popover to the pointer, and tells the app of no change", async () => {
  const log = logged();
  using page = menuOf({ popover: listeners(log) });
  rightClick(page.get("area"), [100, 100]);
  await page.opens();
  await page.isAt(100, 100);

  rightClick(page.get("area"), [180, 160]);
  await page.isAt(180, 160);
  expect(page.isOpen()).toBe(true);
  expect(log.said).toEqual(["change:true", "open"]);
});

test("a press of the main button on the area closes the open Popover, and a right press on the page does too", async () => {
  using page = menuOf();
  rightClick(page.get("area"), [100, 100]);
  await page.opens();
  mouse(page.get("area"), "mousedown", 0, [100, 100]);
  await page.closes();

  rightClick(page.get("area"), [100, 100]);
  await page.opens();
  mouse(page.get("after"), "mousedown", 2, [5, 5]);
  await page.closes();
});

test("a controlled Popover is asked to open, and opens at the pointer once the app does it", async () => {
  const [opened, setOpened] = createSignal(false);
  const asked: boolean[] = [];
  using page = menuOf({
    popover: {
      get opened() {
        return opened();
      },
      onChange: (next) => void asked.push(next),
    },
  });
  rightClick(page.get("area"), [120, 130]);
  await atRest();
  expect(asked).toEqual([true]);
  expect(page.isOpen()).toBe(false);
  setOpened(true);
  flush();
  await page.opens();
  await page.isAt(120, 130);
});

test("an app that is disabled while it loads what to show still gets the Popover at the pointer", async () => {
  const [props, setProps] = createSignal({ opened: false, disabled: false });
  using page = menuOf({
    popover: {
      get opened() {
        return props().opened;
      },
      get disabled() {
        return props().disabled;
      },
    },
  });
  rightClick(page.get("area"), [120, 130]);
  for (const next of [
    { opened: false, disabled: true },
    { opened: true, disabled: false },
  ]) {
    setProps(next);
    flush();
    await atRest();
  }
  await page.opens();
  await page.isAt(120, 130);
});

test("a handler above the area that prevents the default keeps the Popover closed", async () => {
  using page = menuOf({ menu: { onContextMenu: (event) => event.preventDefault() } });
  rightClick(page.get("area"), [100, 100]);
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test.each<[string, Given]>([
  ["the area", { area: { onContextMenu: (event) => event.stopPropagation() } }],
  ["Popover.ContextMenu", { menu: { onContextMenu: (event) => event.stopPropagation() } }],
])("a handler of %s that only stops contextmenu leaves the Popover opening", async (_, given) => {
  using page = menuOf(given);
  expect(rightClick(page.get("area"), [100, 100]).defaultPrevented).toBe(true);
  await page.opens();
});

test("a handler of what the area holds that only stops contextmenu leaves the Popover opening", async () => {
  const held = document.createElement("span");
  held.addEventListener("contextmenu", (event) => event.stopPropagation());
  using page = menuOf({ area: { ref: (area) => area.append(held) } });
  expect(rightClick(held, [100, 100]).defaultPrevented).toBe(true);
  await page.opens();
});

test("an app that opens a controlled Popover from its own target gets it beside the target", async () => {
  const [opened, setOpened] = createSignal(false);
  using page = menuOf({
    popover: {
      get opened() {
        return opened();
      },
      onChange: setOpened,
    },
    beside: () => (
      <Popover.Target>
        <button
          data-testid="target"
          onClick={() => setOpened((before) => !before)}
          style={{ position: "fixed", left: "300px", top: "20px", width: "100px", height: "40px" }}
          type="button"
        >
          Actions
        </button>
      </Popover.Target>
    ),
  });
  rightClick(page.get("area"), [100, 100]);
  await page.opens();
  await page.isAt(100, 100);
  page.get("target").click();
  await page.closes();
  page.get("target").click();
  await page.opens();
  await page.isAt(350, 60);
});

test("a second right click on an svg moves its Popover and never closes it", async () => {
  const log = logged();
  using page = shown(() => (
    <Popover {...listeners(log)} transitionProps={{ duration: 0 }}>
      <Popover.ContextMenu>
        <svg data-testid="area" height="100" width="100" />
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions">Actions</Popover.Dropdown>
    </Popover>
  ));
  rightClick(page.get("area"), [20, 20]);
  await expect.poll(() => log.said).toEqual(["change:true", "open"]);
  rightClick(page.get("area"), [40, 40]);
  await atRest();
  expect(log.said).toEqual(["change:true", "open"]);
});

const nested = () =>
  shown(() => (
    <Popover>
      <Popover.ContextMenu>
        <div data-testid="outer">
          <Popover>
            <Popover.ContextMenu>
              <div data-testid="inner">Inner</div>
            </Popover.ContextMenu>
            <Popover.Dropdown aria-label="Inner">Inner actions</Popover.Dropdown>
          </Popover>
        </div>
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Outer">Outer actions</Popover.Dropdown>
    </Popover>
  ));

const openNames = () =>
  [...document.querySelectorAll("[role=dialog]:popover-open")].map((node) => node.ariaLabel);

test("only the innermost of two nested areas answers a right click", async () => {
  using page = nested();
  rightClick(page.get("inner"), [20, 20]);
  await atRest();
  await expect.poll(openNames).toEqual(["Inner"]);
});

test("only the innermost of two nested areas answers a finger that rests", async () => {
  using clock = holdingTheClock();
  using page = nested();
  finger(page.get("inner"), "touchstart", [20, 20]);
  clock.passes(500);
  vi.useRealTimers();
  await atRest();
  await expect.poll(openNames).toEqual(["Inner"]);
});

test("a handler that prevents the default of contextmenu stops the long press it comes from", async () => {
  using clock = holdingTheClock();
  using page = menuOf({ area: { onContextMenu: (event) => event.preventDefault() } });
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  mouse(area, "contextmenu", 0, [90, 110]);
  clock.passes(600);
  vi.useRealTimers();
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("a finger that rests opens the Popover under it, and its lift is no click", async () => {
  using clock = holdingTheClock();
  using page = menuOf();
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  clock.passes(499);
  expect(page.isOpen()).toBe(false);
  clock.passes(1);
  await page.opens();
  await page.isAt(90, 110);
  expect(finger(area, "touchend", [90, 110]).defaultPrevented).toBe(true);
});

test("a finger that rests while another one is held elsewhere opens the Popover under itself", async () => {
  using clock = holdingTheClock();
  using page = menuOf();
  finger(page.get("area"), "touchstart", [90, 110], [[300, 400]]);
  clock.passes(500);
  await page.opens();
  await page.isAt(90, 110);
});

test("a touch that names no finger opens nothing", () => {
  using clock = holdingTheClock();
  using page = menuOf();
  const touch = new Event("touchstart", { bubbles: true, cancelable: true });
  page.get("area").dispatchEvent(Object.assign(touch, { touches: [], changedTouches: [] }));
  expect(() => clock.passes(500)).not.toThrow();
  expect(page.isOpen()).toBe(false);
});

test("a contextmenu that follows a long press leaves the Popover where the finger is, and a right click after the finger is gone moves it", async () => {
  using clock = holdingTheClock();
  using page = menuOf();
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  clock.passes(500);
  expect(mouse(area, "contextmenu", 0, [140, 150]).defaultPrevented).toBe(true);
  clock.passes(1);
  await page.opens();
  await atRest();
  await page.isAt(90, 110);
  finger(area, "touchend", [90, 110]);
  rightClick(area, [180, 160]);
  await page.isAt(180, 160);
});

test("a second contextmenu of one touch leaves the Popover where the first opened it", async () => {
  using _clock = holdingTheClock();
  using page = menuOf();
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  mouse(area, "contextmenu", 0, [90, 110]);
  await page.opens();
  expect(mouse(area, "contextmenu", 0, [140, 150]).defaultPrevented).toBe(true);
  await atRest();
  await page.isAt(90, 110);
});

test("a right click whose default a handler prevents does not keep the next one from opening the Popover", async () => {
  let isRefused = true;
  using page = menuOf({
    area: {
      onContextMenu: (event) => {
        if (isRefused) event.preventDefault();
      },
    },
  });
  rightClick(page.get("area"), [100, 100]);
  isRefused = false;
  rightClick(page.get("area"), [120, 130]);
  await page.opens();
  await page.isAt(120, 130);
});

test("a handler of the document that prevents the default keeps the Popover closed", async () => {
  using page = menuOf();
  const refuses = (event: Event) => event.preventDefault();
  document.addEventListener("contextmenu", refuses);
  onTestFinished(() => document.removeEventListener("contextmenu", refuses));
  rightClick(page.get("area"), [100, 100]);
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("a handler that sends a contextmenu of its own before it prevents the default keeps the Popover closed", async () => {
  using page = menuOf({
    area: {
      onContextMenu: (event) => {
        event.stopPropagation();
        document.body.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
        event.preventDefault();
      },
    },
  });
  rightClick(page.get("area"), [100, 100]);
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("a contextmenu of the area that the page later sends to another element asks for nothing there", async () => {
  const asked: boolean[] = [];
  using page = menuOf({ popover: { opened: false, onChange: (next) => void asked.push(next) } });
  const event = new MouseEvent("contextmenu", { bubbles: true, button: 2 });
  page.get("area").dispatchEvent(event);
  await atRest();
  expect(asked).toEqual([true]);
  page.get("after").dispatchEvent(event);
  await atRest();
  expect(asked).toEqual([true]);
});

test("a tap and a finger that moves away do not open the Popover", async () => {
  using clock = holdingTheClock();
  using page = menuOf({ menu: { longPressDelay: 60 } });
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  expect(finger(area, "touchend", [90, 110]).defaultPrevented).toBe(false);
  finger(area, "touchstart", [90, 110]);
  finger(area, "touchmove", [90, 160]);
  clock.passes(120);
  expect(page.isOpen()).toBe(false);
});

test("a browser that sends contextmenu during a long press opens the Popover once", async () => {
  const log = logged();
  using clock = holdingTheClock();
  using page = menuOf({ popover: listeners(log), menu: { longPressDelay: 60 } });
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  expect(mouse(area, "contextmenu", 0, [140, 150]).defaultPrevented).toBe(true);
  clock.passes(120);
  finger(area, "touchend", [90, 110]);
  vi.useRealTimers();
  await atRest();
  await page.isAt(140, 150);
  expect(log.said).toEqual(["change:true", "open"]);
});

test("a finger that came down while the menu was disabled does not open it once it is not", async () => {
  const [off, setOff] = createSignal(true);
  using clock = holdingTheClock();
  using page = menuOf({
    menu: {
      get disabled() {
        return off();
      },
    },
  });
  finger(page.get("area"), "touchstart", [90, 110]);
  clock.passes(100);
  setOff(false);
  flush();
  clock.passes(600);
  vi.useRealTimers();
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("disabled stops a long press and leaves the text selectable", async () => {
  const [off, setOff] = createSignal(true);
  using clock = holdingTheClock();
  using page = menuOf({
    menu: {
      longPressDelay: 30,
      get disabled() {
        return off();
      },
    },
  });
  const area = page.get("area");
  finger(area, "touchstart", [90, 110]);
  clock.passes(80);
  expect(finger(area, "touchend", [90, 110]).defaultPrevented).toBe(false);
  expect(page.isOpen()).toBe(false);
  expect(getComputedStyle(area).userSelect).not.toBe("none");
  setOff(false);
  flush();
  finger(area, "touchstart", [90, 110]);
  clock.passes(30);
  await page.opens();
});

test("a Popover with a target too opens beside it after it was open at the pointer", async () => {
  using page = menuOf({
    beside: () => (
      <Popover.Target>
        <button
          data-testid="target"
          style={{ position: "fixed", left: "300px", top: "20px", width: "100px", height: "40px" }}
          type="button"
        >
          Actions
        </button>
      </Popover.Target>
    ),
  });
  rightClick(page.get("area"), [100, 100]);
  await page.opens();
  await page.isAt(100, 100);
  page.get("target").click();
  await page.closes();
  page.get("target").click();
  await page.opens();
  await page.isAt(350, 60);
});

test("a right click opens the Popover at the pointer while its target is scrolled out of view", async () => {
  using menu = menuOf({
    beside: () => (
      <div data-testid="scroller" style={{ height: "60px", overflow: "auto" }}>
        <Popover.Target>
          <button type="button">Target</button>
        </Popover.Target>
        <div style={{ height: "400px" }} />
      </div>
    ),
  });
  menu.get("scroller").scrollTop = 300;
  rightClick(menu.get("area"), [120, 120]);
  await menu.opens();
  await menu.isAt(120, 120);
  await atRest();
  expect(menu.get("dropdown").checkVisibility({ visibilityProperty: true })).toBe(true);
});

test("beside a Popover.Target, the target names the dropdown and no two elements share an id", async () => {
  using page = shown(() => (
    <Popover defaultOpened>
      <Popover.Target>
        <button data-testid="target" type="button">
          Actions
        </button>
      </Popover.Target>
      <Popover.ContextMenu>
        <div data-testid="first">First</div>
      </Popover.ContextMenu>
      <Popover.ContextMenu>
        <div data-testid="second">Second</div>
      </Popover.ContextMenu>
      <Popover.Dropdown data-testid="dropdown">Rename</Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")).not.toBe(null);
  const { id } = page.get("target");
  expect(page.get("dropdown").getAttribute("aria-labelledby")).toBe(id);
  expect(page.get("first").id).toBe("");
  expect(page.get("second").id).toBe("");
  expect(page.get("second").getAttribute("aria-controls")).toBe(page.get("dropdown").id);
});

test("of two areas without a Popover.Target one names the dropdown, and the other once it is gone", async () => {
  const [isListed, setListed] = createSignal(true);
  using page = shown(() => (
    <Popover defaultOpened>
      <Popover.ContextMenu>
        <div data-testid="first">First</div>
      </Popover.ContextMenu>
      <Show when={isListed()}>
        <Popover.ContextMenu>
          <div data-testid="second">Second</div>
        </Popover.ContextMenu>
      </Show>
      <Popover.Dropdown data-testid="dropdown">Rename</Popover.Dropdown>
    </Popover>
  ));
  await expect.poll(() => page.find("dropdown")).not.toBe(null);
  const named = page.get("dropdown").getAttribute("aria-labelledby");
  expect([page.get("first").id, page.get("second").id]).toEqual(["", named]);
  setListed(false);
  await expect.poll(() => page.get("first").id).toBe(named);
});

test.each<[string, JSX.HTMLAttributes<HTMLElement>, string | null]>([
  ["a role that can expand", { role: "button" }, "false"],
  ["a role that cannot", { role: "group" }, null],
])("%s given to Popover.ContextMenu decides on aria-expanded", async (_, menu, expected) => {
  using page = menuOf({ menu });
  await expect.poll(() => page.get("area").getAttribute("aria-haspopup")).toBe("dialog");
  expect(page.get("area").getAttribute("aria-expanded")).toBe(expected);
});

test("aria-expanded follows a role that changes", async () => {
  const [role, setRole] = createSignal<"group" | "button">("group");
  using page = menuOf({
    menu: {
      get role() {
        return role();
      },
    },
  });
  await expect.poll(() => page.get("area").getAttribute("aria-haspopup")).toBe("dialog");
  setRole("button");
  flush();
  expect(page.get("area").getAttribute("aria-expanded")).toBe("false");
  setRole("group");
  flush();
  expect(page.get("area").hasAttribute("aria-expanded")).toBe(false);
});

test("a table row has no aria-expanded, and a function child keeps its own id beside a Popover.Target", async () => {
  using page = shown(() => (
    <Popover>
      <Popover.Target>
        <button type="button">Actions</button>
      </Popover.Target>
      <table>
        <tbody>
          <Popover.ContextMenu>
            <tr data-testid="row">
              <td>Row</td>
            </tr>
          </Popover.ContextMenu>
        </tbody>
      </table>
      <Popover.ContextMenu>
        {(given) => (
          <Box id="mine" {...given} data-testid="own">
            Own
          </Box>
        )}
      </Popover.ContextMenu>
    </Popover>
  ));
  await expect.poll(() => page.get("row").getAttribute("aria-haspopup")).toBe("dialog");
  expect(page.get("row").hasAttribute("aria-expanded")).toBe(false);
  expect(page.get("own").id).toBe("mine");
});

test("a function child is given what to spread", async () => {
  using page = shown(() => (
    <Popover>
      <Popover.ContextMenu>
        {(given) => (
          <div {...given} data-testid="area">
            Area
          </div>
        )}
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions">Actions</Popover.Dropdown>
    </Popover>
  ));
  rightClick(page.get("area"), [30, 20]);
  await expect.poll(() => page.get("area").dataset.expanded).toBe("true");
});

test("in a Modal, a right press on the area keeps the Popover open and a press outside the Modal closes it", async () => {
  using page = shown(() => (
    <Modal closeOnClickOutside={false} label="Files" onClose={() => undefined} opened>
      <Popover transitionProps={{ duration: 0 }}>
        <Popover.ContextMenu>
          <div data-testid="area">Area</div>
        </Popover.ContextMenu>
        <Popover.Dropdown aria-label="Actions" data-testid="dropdown">
          Actions
        </Popover.Dropdown>
      </Popover>
    </Modal>
  ));
  const isOpen = () => page.find("dropdown")?.matches(":popover-open") === true;
  await expect.poll(() => page.find("area")).not.toBe(null);
  const { left, top } = page.get("area").getBoundingClientRect();
  rightClick(page.get("area"), [left + 5, top + 5]);
  await expect.poll(isOpen).toBe(true);
  rightClick(page.get("area"), [left + 20, top + 5]);
  await atRest();
  expect(isOpen()).toBe(true);
  const overlay = document.querySelector<HTMLElement>(".osechi-Modal-overlay");
  if (overlay === null) throw new Error("the Modal has no overlay.");
  await userEvent.click(overlay, { position: { x: 5, y: 5 } });
  await expect.poll(isOpen).toBe(false);
});

test("an element that stays on the page after its Popover.ContextMenu is gone has its own text selection and its right click back", async () => {
  const area = document.createElement("div");
  area.textContent = "Area";
  area.style.userSelect = "text";
  const [isShown, setShown] = createSignal(true);
  using page = shown(() => (
    <Show when={isShown()}>
      <Popover>
        <Popover.ContextMenu>{area}</Popover.ContextMenu>
        <Popover.Dropdown aria-label="Actions">Actions</Popover.Dropdown>
      </Popover>
    </Show>
  ));
  expect(area.style.userSelect).toBe("none");
  expect(rightClick(area, [10, 10]).defaultPrevented).toBe(true);
  setShown(false);
  flush();
  page.host.append(area);
  expect(area.style.userSelect).toBe("text");
  expect(rightClick(area, [10, 10]).defaultPrevented).toBe(false);
});

test("a finger that rests while the menu is disabled for a moment does not open it", () => {
  const [disabled, setDisabled] = createSignal(false);
  using page = menuOf({
    menu: {
      get disabled() {
        return disabled();
      },
    },
  });
  using clock = holdingTheClock();
  finger(page.get("area"), "touchstart", [100, 100]);
  for (const next of [true, false]) {
    setDisabled(next);
    flush();
  }
  clock.passes(1000);
  expect(page.isOpen()).toBe(false);
});

test("a button with no role of its own says whether the Popover is open", async () => {
  using page = shown(() => (
    <Popover transitionProps={{ duration: 0 }}>
      <Popover.ContextMenu>
        <button data-testid="area" type="button">
          Area
        </button>
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions">Actions</Popover.Dropdown>
    </Popover>
  ));
  const isExpanded = () => page.get("area").getAttribute("aria-expanded");
  await expect.poll(isExpanded).toBe("false");
  rightClick(page.get("area"), [10, 10]);
  await expect.poll(isExpanded).toBe("true");
});

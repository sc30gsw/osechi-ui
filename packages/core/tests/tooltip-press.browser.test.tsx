import type { JSX } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { TooltipProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
  tabToTheTarget,
  tooltipPage,
} from "#/tests/tooltip-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Tooltip } = library;

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

test("focus from a press shows nothing, and neither does focus with events.focus false", async () => {
  using page = tooltipPage({ events: { hover: false } });
  await userEvent.click(page.get("target"));
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  page.setProps({ events: { focus: false } });
  await tabToTheTarget(page);
  expect(page.isOpen()).toBe(false);
});

test("a press outside hides it, one on the target or in it does not, and closeOnClickOutside false keeps it", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  await userEvent.click(page.get("target"));
  await userEvent.click(page.get("tooltip"));
  expect(page.isOpen()).toBe(true);
  page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await page.closes();
  using kept = tooltipPage({ defaultOpened: true, closeOnClickOutside: false });
  await kept.opens();
  kept.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  flush();
  expect(kept.isOpen()).toBe(true);
});

test("events.click makes a press show and hide it, by mouse, Enter and Space, and the pointer and the focus do nothing", async () => {
  using page = tooltipPage({ events: { click: true, hover: true, focus: true } });
  await userEvent.hover(page.get("target"));
  await tabToTheTarget(page);
  expect(page.isOpen()).toBe(false);
  await userEvent.click(page.get("target"));
  await page.opens();
  await pointerRestsAway();
  expect(page.isOpen()).toBe(true);
  await userEvent.click(page.get("target"));
  await page.closes();
  await userEvent.keyboard("{Enter}");
  await page.opens();
  await userEvent.keyboard(" ");
  await page.closes();
});

test("events.click hears Enter and Space on a target that is no button, once for each press", async () => {
  using page = shown(() => (
    <Tooltip label="More" data-testid="tooltip" events={{ click: true }}>
      <span data-testid="target" role="button" tabindex={0}>
        More
      </span>
    </Tooltip>
  ));
  const state = stateOf(page.find);
  page.get("target").focus();
  await userEvent.keyboard("{Enter}");
  await state.opens();
  await userEvent.keyboard(" ");
  await state.closes();
});

test("a mouse that leaves the target after a touch on it closes the tooltip", async () => {
  using page = tooltipPage({ interactive: false });
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  target.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch" }));
  await pointerRestsAway();
  await page.closes();
});

test("a mouse that leaves the target after a touch on it still waits for closeDelay", async () => {
  using page = tooltipPage({ interactive: false, closeDelay: 600_000 });
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  target.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch" }));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a mouse that moves off after taps on the target and elsewhere closes the tooltip", async () => {
  using page = tooltipPage({ closeOnClickOutside: false });
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  for (const name of ["pointerenter", "pointerdown", "pointerleave"]) {
    target.dispatchEvent(new PointerEvent(name, { pointerType: "touch" }));
  }
  target.dispatchEvent(new MouseEvent("mouseleave"));
  await page.closes();
});

test("a tooltip that starts shown stays as a tap on it is over, when presses outside do not close it", async () => {
  using page = tooltipPage({ defaultOpened: true, closeOnClickOutside: false });
  await page.opens();
  const tooltip = page.get("tooltip");
  for (const name of ["pointerenter", "pointerdown", "pointerleave"]) {
    tooltip.dispatchEvent(new PointerEvent(name, { pointerType: "touch" }));
  }
  tooltip.dispatchEvent(new MouseEvent("mouseenter"));
  document.body.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a mouse that came back to the tooltip as it closes, and then to a tapped target, closes it as it leaves", async () => {
  using page = tooltipPage({ closeDelay: 600_000, closeOnClickOutside: false });
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  await pointerRestsAway();
  await pointerRestsOn(page.get("tooltip"));
  target.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch" }));
  target.dispatchEvent(new MouseEvent("mouseenter"));
  target.dispatchEvent(new MouseEvent("mouseleave"));
  await page.closes();
});

test("a tooltip that starts shown stays as a tap comes and goes, when presses outside do not close it", async () => {
  using page = tooltipPage({ defaultOpened: true, closeOnClickOutside: false });
  const target = page.get("target");
  await page.opens();
  for (const name of ["pointerenter", "pointerdown", "pointerleave"]) {
    target.dispatchEvent(new PointerEvent(name, { pointerType: "touch" }));
  }
  for (const name of ["mouseenter", "mousemove", "mouseleave"]) {
    target.dispatchEvent(new MouseEvent(name));
  }
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a tooltip the mouse rests on stays as a touch lands on its target", async () => {
  using page = tooltipPage({});
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  await pointerRestsOn(page.get("tooltip"));
  const { left, top } = target.getBoundingClientRect();
  const over = { bubbles: true, clientX: left + 50, clientY: top + 20 };
  target.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
  target.dispatchEvent(new MouseEvent("mouseenter", { ...over, bubbles: false }));
  target.dispatchEvent(new MouseEvent("mousemove", over));
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a touch shows nothing, and with events.touch it shows the tooltip at once", async () => {
  using page = tooltipPage({ openDelay: 600_000 });
  const tap = () => {
    const target = page.get("target");
    target.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
    target.dispatchEvent(new MouseEvent("mouseenter"));
    target.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    flush();
  };
  tap();
  await atRest();
  expect(page.isOpen()).toBe(false);
  page.setProps({ events: { touch: true } });
  tap();
  await page.opens();
});

function plainTarget(given: Partial<TooltipProps> = {}, inside: () => JSX.Element = () => "More") {
  const [props, setProps] = createSignal(given);
  const page = shown(() => (
    <Tooltip label="Tip" data-testid="tooltip" {...props()}>
      <span data-testid="target" role="button" tabindex={0}>
        {inside()}
      </span>
    </Tooltip>
  ));
  const press = (type: "keydown" | "keyup", key: string) => {
    const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
    page.get("target").dispatchEvent(event);
    flush();
    return event;
  };
  return {
    ...page,
    ...stateOf(page.find),
    press,
    setProps: (next: Partial<TooltipProps>) => {
      setProps(() => next);
      flush();
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const onPress = { events: { click: true } } as const;

test("with events.click a target that is no button opens as Space comes up after it went down there, whatever other key comes up", async () => {
  using page = plainTarget(onPress);
  page.press("keyup", " ");
  expect(page.isOpen(), "down elsewhere").toBe(false);
  page.press("keydown", " ");
  page.press("keyup", "Shift");
  expect(page.isOpen(), "still down").toBe(false);
  page.press("keyup", " ");
  await page.opens();
  page.press("keyup", " ");
  expect(page.isOpen(), "up once more").toBe(true);
});

test("Space on a plain target scrolls the page unless events.click takes it, and no other key is taken", () => {
  using page = plainTarget();
  const isTaken = (key: string) => page.press("keydown", key).defaultPrevented;
  expect(isTaken(" ")).toBe(false);
  page.setProps(onPress);
  expect([isTaken(" "), isTaken("ArrowDown"), isTaken("Tab")]).toEqual([true, false, false]);
});

test("with events.click a key the page keeps to itself does nothing, going down or coming up", () => {
  using page = plainTarget(onPress);
  const target = page.get("target");
  const keeps = (event: Event) => event.preventDefault();
  target.addEventListener("keydown", keeps, true);
  page.press("keydown", "Enter");
  target.removeEventListener("keydown", keeps, true);
  target.addEventListener("keyup", keeps, true);
  page.press("keydown", " ");
  page.press("keyup", " ");
  expect(page.isOpen()).toBe(false);
});

test("with events.click a press by Enter on a button in the target counts once", async () => {
  using page = plainTarget(onPress, () => (
    <button data-testid="inside" type="button">
      More
    </button>
  ));
  page.get("inside").focus();
  await userEvent.keyboard("{Enter}");
  await page.opens();
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("events.click that goes and comes back still hears each press once", async () => {
  using page = plainTarget(onPress);
  page.setProps({ events: {} });
  page.press("keydown", "Enter");
  page.get("target").click();
  flush();
  expect(page.isOpen()).toBe(false);
  page.setProps(onPress);
  page.press("keydown", "Enter");
  await page.opens();
  page.get("target").click();
  await page.closes();
});

test("a press in a tooltip the focus shows holds it until the mouse leaves, and the focus shows and hides it as before", async () => {
  using page = tooltipPage();
  await tabToTheTarget(page);
  await page.opens();
  await pointerRestsOn(page.get("tooltip"));
  await userEvent.click(page.get("tooltip"));
  await atRest();
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  await page.closes();
  await tabToTheTarget(page);
  await page.opens();
  page.get("after").focus();
  await page.closes();
});

test("a tooltip the focus shows stays as a tap on its target is over, also after a mouse was there", async () => {
  using page = tooltipPage();
  const target = page.get("target");
  await pointerRestsOn(target);
  await page.opens();
  await pointerRestsAway();
  await page.closes();
  await tabToTheTarget(page);
  await page.opens();
  for (const name of ["pointerenter", "pointerdown", "pointerleave"]) {
    target.dispatchEvent(new PointerEvent(name, { pointerType: "touch" }));
  }
  target.dispatchEvent(new MouseEvent("mouseleave"));
  await atRest();
  expect(page.isOpen()).toBe(true);
});

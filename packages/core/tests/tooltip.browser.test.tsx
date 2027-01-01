import { createSignal, Errored, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { TooltipProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
  tooltipPage,
} from "#/tests/tooltip-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Link, Modal, OsechiProvider, Paper, Popover, Tooltip } = library;

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

function timersByHand() {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
}

function passes(milliseconds: number) {
  vi.advanceTimersByTime(milliseconds);
  flush();
}

const boxOf = (element: Element) => element.getBoundingClientRect();

async function tabToTheTarget(page: ReturnType<typeof tooltipPage>) {
  page.get("before").focus();
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(page.get("target"));
}

test("the pointer shows the tooltip above its target, which it describes, and hides it as it leaves", async () => {
  using page = tooltipPage();
  expect(page.find("tooltip")).toBeNull();
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  const target = boxOf(page.get("target"));
  const tooltip = boxOf(page.get("tooltip"));
  expect(target.top - tooltip.bottom).toBeCloseTo(5, 0);
  expect(tooltip.left + tooltip.width / 2).toBeCloseTo(target.left + target.width / 2, 0);
  expect(page.get("tooltip").getAttribute("role")).toBe("tooltip");
  expect(page.get("target").getAttribute("aria-describedby")).toBe(page.get("tooltip").id);
  await pointerRestsAway();
  await page.closes();
  await expect.poll(() => page.find("tooltip")).toBeNull();
  expect(page.get("target").hasAttribute("aria-describedby")).toBe(false);
});

test("focus from the keyboard shows the tooltip at once, whatever openDelay is, and blur hides it", async () => {
  using page = tooltipPage({ openDelay: 600_000 });
  await tabToTheTarget(page);
  await page.opens();
  await userEvent.keyboard("{Tab}");
  await page.closes();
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

test("Escape hides the tooltip without moving the pointer or the focus, wherever the focus is", async () => {
  using page = tooltipPage();
  await userEvent.hover(page.get("target"));
  await page.opens();
  page.get("after").focus();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  await tabToTheTarget(page);
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  await tabToTheTarget(page);
  await page.opens();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  expect(document.activeElement).toBe(page.get("target"));
});

test("closeOnEscape false keeps it shown at Escape", async () => {
  using page = tooltipPage({ closeOnEscape: false });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await userEvent.keyboard("{Escape}");
  expect(page.isOpen()).toBe(true);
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

test.for(["top", "right", "bottom", "left"] as const)(
  "at %s the pointer can go through the gap onto the tooltip, which stays until the pointer leaves it",
  async (position) => {
    using page = tooltipPage({ offset: 30, position }, { left: 180, top: 200 });
    await userEvent.hover(page.get("target"));
    await page.opens();
    await atRest();
    expect(page.get("tooltip").hasAttribute("data-interactive")).toBe(true);
    const { left, right, top, bottom, width, height } = boxOf(page.get("target"));
    const middle = { x: left + width / 2, y: top + height / 2 };
    const inTheGap = {
      top: { ...middle, y: top - 15 },
      right: { ...middle, x: right + 15 },
      bottom: { ...middle, y: bottom + 15 },
      left: { ...middle, x: left - 15 },
    }[position];
    await userEvent.hover(document.documentElement, { position: inTheGap });
    expect(page.isOpen()).toBe(true);
    await userEvent.hover(page.get("tooltip"));
    await atRest();
    expect(page.isOpen()).toBe(true);
    await pointerRestsAway();
    await page.closes();
  },
);

test("the pointer that leaves on another side, or beside the gap, hides it at once", async () => {
  using page = tooltipPage({ offset: 30 });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  const target = boxOf(page.get("target"));
  await userEvent.hover(document.documentElement, {
    position: { x: target.left + target.width / 2, y: target.bottom + 10 },
  });
  await page.closes();
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  await userEvent.hover(document.documentElement, {
    position: { x: target.left - 30, y: target.top - 15 },
  });
  await page.closes();
});

test("interactive false lets the pointer through the tooltip, and it closes as the pointer leaves the target", async () => {
  using page = tooltipPage({ interactive: false, offset: 0 });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  expect(page.get("tooltip").hasAttribute("data-interactive")).toBe(false);
  expect(getComputedStyle(page.get("tooltip")).pointerEvents).toBe("none");
  const tooltip = boxOf(page.get("tooltip"));
  await userEvent.hover(document.documentElement, {
    position: { x: tooltip.left + tooltip.width / 2, y: tooltip.top + tooltip.height / 2 },
  });
  await page.closes();
});

test("openDelay and closeDelay wait, and a pointer that comes back or leaves in time changes nothing", async () => {
  timersByHand();
  using page = tooltipPage({ openDelay: 60_000, closeDelay: 40_000 });
  await pointerRestsOn(page.get("target"));
  passes(30_000);
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  passes(60_000);
  expect(page.isOpen()).toBe(false);
  await pointerRestsOn(page.get("target"));
  passes(60_000);
  await page.opens();
  await pointerRestsAway();
  passes(20_000);
  expect(page.isOpen()).toBe(true);
  await pointerRestsOn(page.get("target"));
  passes(40_000);
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  passes(40_000);
  await page.closes();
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

test("a tooltip that starts shown is at its full look before the page draws a frame, and moves when it opens again", async () => {
  const drawsNoFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(0);
  onTestFinished(() => drawsNoFrame.mockRestore());
  using page = tooltipPage({ opened: true, transitionProps: { duration: 600_000 } });
  await page.opens();
  const look = () => {
    const { opacity, transform } = getComputedStyle(page.get("tooltip"));
    return { opacity, transform, moves: page.get("tooltip").getAnimations().length };
  };
  await expect.poll(look).toEqual({ opacity: "1", transform: "none", moves: 0 });
  drawsNoFrame.mockRestore();
  page.setProps({ opened: false, transitionProps: { duration: 600_000, exitDuration: 0 } });
  await page.closes();
  page.setProps({ opened: true });
  await expect.poll(() => look().moves).toBeGreaterThan(0);
});

test("a tooltip that starts shown closes as a mouse that came onto it leaves", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  await pointerRestsOn(page.get("tooltip"));
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  await page.closes();
});

test("a tooltip that the focus shows stays as a mouse passes over it", async () => {
  using page = tooltipPage();
  page.get("target").focus({ focusVisible: true });
  await page.opens();
  await pointerRestsOn(page.get("tooltip"));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a tooltip with the focus on something in it stays as a mouse passes over it", async () => {
  using page = tooltipPage({
    label: <a href="#more">More</a>,
    withinPortal: false,
    defaultOpened: true,
  });
  await page.opens();
  page.get("tooltip").querySelector("a")?.focus();
  await pointerRestsOn(page.get("tooltip"));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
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

test("a tooltip that starts shown closes as a mouse that was there before leaves its target", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  page.get("target").dispatchEvent(new MouseEvent("mouseleave"));
  await page.closes();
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

test("a controlled tooltip changes only with opened", async () => {
  using page = tooltipPage({ opened: false });
  await userEvent.hover(page.get("target"));
  await tabToTheTarget(page);
  expect(page.isOpen()).toBe(false);
  page.setProps({ opened: true });
  await page.opens();
  await userEvent.keyboard("{Escape}");
  page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await pointerRestsAway();
  expect(page.isOpen()).toBe(true);
  page.setProps({ opened: false });
  await page.closes();
});

test("disabled hides it, also a controlled one, and enabling it again shows none that was not asked for", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  page.setProps({ disabled: true });
  await page.closes();
  await userEvent.hover(page.get("target"));
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  page.setProps({ disabled: false });
  await atRest();
  expect(page.isOpen()).toBe(false);
  page.setProps({ opened: true, disabled: true });
  expect(page.isOpen()).toBe(false);
});

test("a tooltip that goes back from controlled answers the pointer, though a delay ran when it became controlled", async () => {
  timersByHand();
  using page = tooltipPage({ openDelay: 60_000 });
  await userEvent.hover(page.get("target"));
  page.setProps({ opened: false });
  passes(60_000);
  page.setProps({ opened: undefined });
  await pointerRestsAway();
  await userEvent.hover(page.get("target"));
  passes(60_000);
  await page.opens();
});

test("keepMounted keeps the closed tooltip in the document, hidden", async () => {
  using page = tooltipPage({ keepMounted: true });
  await expect.poll(() => page.find("tooltip")).not.toBeNull();
  expect(getComputedStyle(page.get("tooltip")).display).toBe("none");
  await userEvent.hover(page.get("target"));
  await page.opens();
  await pointerRestsAway();
  await page.closes();
  await atRest();
  expect(getComputedStyle(page.get("tooltip")).display).toBe("none");
});

test("target names the element by a selector, an element or a function, and children are not rendered", async () => {
  const [target, setTarget] = createSignal<TooltipProps["target"]>("#first");
  using page = shown(() => (
    <>
      <button id="first" data-testid="first" aria-describedby="hint" type="button">
        First
      </button>
      <button data-testid="second" type="button">
        Second
      </button>
      <Tooltip label="Tip" data-testid="tooltip" target={target()}>
        <button data-testid="child" type="button">
          Child
        </button>
      </Tooltip>
    </>
  ));
  const state = stateOf(page.find);
  expect(page.find("child")).toBeNull();
  await userEvent.hover(page.get("first"));
  await state.opens();
  expect(page.get("first").getAttribute("aria-describedby")).toBe(`hint ${page.get("tooltip").id}`);
  await pointerRestsAway();
  await state.closes();
  expect(page.get("first").getAttribute("aria-describedby")).toBe("hint");
  setTarget(() => () => page.get("second"));
  flush();
  await userEvent.hover(page.get("first"));
  expect(state.isOpen()).toBe(false);
  await userEvent.hover(page.get("second"));
  await state.opens();
  await pointerRestsAway();
  setTarget(null);
  flush();
  expect(page.find("child")).not.toBeNull();
});

test("a selector finds an element that comes later", async () => {
  const [ready, setReady] = createSignal(false);
  using page = shown(() => (
    <>
      <Tooltip label="Tip" data-testid="tooltip" target="#late" />
      <Show when={ready()}>
        <button id="late" data-testid="late" type="button">
          Late
        </button>
      </Show>
    </>
  ));
  const state = stateOf(page.find);
  setReady(true);
  flush();
  await atRest();
  await userEvent.hover(page.get("late"));
  await state.opens();
});

test("a shown tooltip hides as its target leaves the page, and the next target does not show it by itself", async () => {
  const [ready, setReady] = createSignal(true);
  using page = shown(() => (
    <>
      <Tooltip label="Tip" data-testid="tooltip" defaultOpened target="#goes" />
      <Show when={ready()}>
        <button id="goes" data-testid="goes" type="button">
          Goes
        </button>
      </Show>
    </>
  ));
  const state = stateOf(page.find);
  await state.opens();
  setReady(false);
  flush();
  await state.closes();
  setReady(true);
  flush();
  await atRest();
  expect(state.isOpen()).toBe(false);
  await userEvent.hover(page.get("goes"));
  await state.opens();
});

test("a function finds an element whose ref comes after the tooltip", async () => {
  let late: HTMLElement | undefined;
  using page = shown(() => (
    <>
      <Tooltip label="Tip" data-testid="tooltip" target={() => late} />
      <button
        data-testid="late"
        type="button"
        ref={(element) => {
          late = element;
        }}
      >
        Late
      </button>
    </>
  ));
  await atRest();
  await userEvent.hover(page.get("late"));
  await stateOf(page.find).opens();
});

test("a tooltip whose props come from a Show leaves with it, shown or not", async () => {
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(event.message);
  };
  window.addEventListener("error", hear);
  onTestFinished(() => window.removeEventListener("error", hear));
  const [user, setUser] = createSignal<{
    readonly delay: number;
    readonly off: boolean;
    readonly arrow: boolean;
  }>();
  using page = shown(() => (
    <Show when={user()}>
      {(given) => (
        <>
          <Tooltip
            label="Tip"
            defaultOpened
            openDelay={given().delay}
            disabled={given().off}
            withArrow={given().arrow}
            withinPortal={false}
          >
            <button data-testid="shown-for-user">Save</button>
          </Tooltip>
          <Tooltip.Floating
            label="Beside"
            defaultOpened
            disabled={given().off}
            withinPortal={false}
          >
            <button>Draw</button>
          </Tooltip.Floating>
        </>
      )}
    </Show>
  ));
  setUser({ delay: 10, off: false, arrow: true });
  flush();
  await atRest();
  expect(page.find("shown-for-user")).not.toBeNull();
  setUser(undefined);
  flush();
  await atRest();
  expect(page.find("shown-for-user")).toBeNull();
  expect(thrown).toEqual([]);
});

test("a shown tooltip hides when the app puts another element in place of its target", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  page.replaceTarget();
  await page.closes();
});

test("after Escape a move on the target shows nothing until the pointer has left it", async () => {
  using page = tooltipPage();
  const target = page.get("target");
  await userEvent.hover(target, { position: { x: 20, y: 20 } });
  await page.opens();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  await userEvent.hover(target, { position: { x: 60, y: 20 } });
  await atRest();
  expect(page.isOpen()).toBe(false);
  await pointerRestsAway();
  await userEvent.hover(target);
  await page.opens();
});

test("the target stays described when the app writes other ids while the tooltip is shown", async () => {
  using page = tooltipPage();
  const target = page.get("target");
  await userEvent.hover(target);
  await page.opens();
  target.setAttribute("aria-describedby", "error");
  await expect
    .poll(() => target.getAttribute("aria-describedby"))
    .toBe(`error ${page.get("tooltip").id}`);
  await pointerRestsAway();
  await page.closes();
  expect(target.getAttribute("aria-describedby")).toBe("error");
});

test("it stays in the page to leave each time it closes, not only the first time", async () => {
  using page = tooltipPage({ transitionProps: { duration: 100_000 } });
  for (const _time of [1, 2]) {
    await userEvent.hover(page.get("target"));
    await page.opens();
    await atRest();
    await pointerRestsAway();
    await page.closes();
    expect(page.find("tooltip")).not.toBeNull();
    await atRest();
    await expect.poll(() => page.find("tooltip")).toBeNull();
  }
});

test("handlers of the pointer and the ref go to the target, next to its own, and class only to the tooltip", async () => {
  const heard: string[] = [];
  let given: Element | undefined;
  using page = shown(() => (
    <Tooltip
      label="Tip"
      data-testid="tooltip"
      class="mine"
      onClick={() => heard.push("click")}
      onMouseEnter={[(given: string) => heard.push(given), "enter"]}
      onPointerDown={() => heard.push("down")}
      ref={(element) => {
        given = element;
      }}
    >
      <button data-testid="target" type="button" onMouseEnter={() => heard.push("own enter")}>
        Target
      </button>
    </Tooltip>
  ));
  await userEvent.click(page.get("target"));
  expect(heard.toSorted()).toEqual(["click", "down", "enter", "own enter"]);
  expect(given).toBe(page.get("target"));
  await stateOf(page.find).opens();
  await userEvent.click(page.get("tooltip"));
  expect(heard).toHaveLength(4);
  expect(page.get("tooltip").classList.contains("mine")).toBe(true);
  expect(page.get("target").classList.contains("mine")).toBe(false);
});

test("text, several elements and no child are refused", () => {
  const refused = (children: () => unknown) => {
    const seen: unknown[] = [];
    using _page = shown(() => (
      <Errored
        fallback={(error) => {
          seen.push(error());
          return null;
        }}
      >
        <Tooltip label="Tip">{children() as never}</Tooltip>
      </Errored>
    ));
    return String(seen[0]);
  };
  expect(refused(() => "text")).toContain("Tooltip takes one element");
  expect(refused(() => undefined)).toContain("Tooltip takes one element");
  expect(
    refused(() => (
      <>
        <button type="button">One</button>
        <button type="button">Two</button>
      </>
    )),
  ).toContain("Tooltip takes one element");
  expect(
    refused(() => (
      <>
        {document.createTextNode("Press")}
        <button type="button">One</button>
      </>
    )),
  ).toContain("Tooltip takes one element");
});

test("a Tooltip on the target of a Popover leaves the Popover its press and its ARIA attributes", async () => {
  using page = shown(() => (
    <Popover>
      <Popover.Target>
        <Tooltip label="Tip" data-testid="tooltip">
          <button data-testid="target" type="button">
            Target
          </button>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
    </Popover>
  ));
  await userEvent.hover(page.get("target"));
  await stateOf(page.find).opens();
  await userEvent.click(page.get("target"));
  await stateOf(page.find, "dropdown").opens();
  expect(page.get("target").getAttribute("aria-expanded")).toBe("true");
  expect(page.get("target").getAttribute("aria-describedby")).toBe(page.get("tooltip").id);
});

test("in place, a Tooltip or a Tooltip.Floating with its tooltip shown is still one target of a Popover", async () => {
  const given: Element[] = [];
  using page = shown(() => (
    <Popover>
      <Popover.Target>
        <Tooltip.Floating
          label="Beside"
          data-testid="floating"
          ref={(element) => given.push(element)}
          withinPortal={false}
        >
          <Tooltip label="Tip" data-testid="tooltip" withinPortal={false}>
            <button data-testid="target" type="button">
              Target
            </button>
          </Tooltip>
        </Tooltip.Floating>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
    </Popover>
  ));
  await userEvent.hover(page.get("target"));
  await stateOf(page.find).opens();
  await atRest();
  expect(stateOf(page.find, "floating").isOpen()).toBe(true);
  expect(given).toEqual([page.get("target")]);
  await userEvent.click(page.get("target"));
  await stateOf(page.find, "dropdown").opens();
});

test("in a Modal the tooltip shows over it, and a press on the tooltip leaves the Modal open", async () => {
  const [opened, setOpened] = createSignal(true);
  using page = shown(() => (
    <Modal opened={opened()} onClose={() => setOpened(false)} title="Modal">
      <Tooltip label="Tip" data-testid="tooltip">
        <button data-testid="target" type="button">
          Target
        </button>
      </Tooltip>
    </Modal>
  ));
  const state = stateOf(page.find);
  await expect.poll(() => page.find("target")).not.toBeNull();
  await atRest();
  await userEvent.hover(page.get("target"));
  await state.opens();
  await atRest();
  const { left, top, width, height } = boxOf(page.get("tooltip"));
  expect(document.elementFromPoint(left + width / 2, top + height / 2)).toBe(page.get("tooltip"));
  await userEvent.click(page.get("tooltip"));
  flush();
  expect(opened()).toBe(true);
});

test("in the test environment it renders in place and moves at once", async () => {
  using page = shown(() => (
    <OsechiProvider env="test">
      <div data-testid="here">
        <Tooltip label="Tip" data-testid="tooltip" defaultOpened>
          <button type="button">Target</button>
        </Tooltip>
      </div>
    </OsechiProvider>
  ));
  await stateOf(page.find).opens();
  expect(page.get("here").contains(page.get("tooltip"))).toBe(true);
});

test("the arrow points at the target from the side the tooltip is on", async () => {
  using page = tooltipPage({ withArrow: true, arrowSize: 10, position: "bottom", opened: true });
  await page.opens();
  await atRest();
  const target = boxOf(page.get("target"));
  const tooltip = boxOf(page.get("tooltip"));
  const arrow = page.get("tooltip").querySelector('[role="presentation"]');
  if (arrow === null) throw new Error("the tooltip has no arrow.");
  expect(tooltip.top - target.bottom).toBeCloseTo(10, 0);
  expect(boxOf(arrow).left + boxOf(arrow).width / 2).toBeCloseTo(target.left + 50, 0);
});

test("it flips to the side with room and tells onPositionChange", async () => {
  const told: string[] = [];
  using page = tooltipPage(
    { opened: true, onPositionChange: (position) => void told.push(position) },
    { left: 150, top: 0 },
  );
  await page.opens();
  await expect.poll(() => told).toEqual(["bottom"]);
  expect(page.get("tooltip").dataset.position).toBe("bottom");
});

test.each([
  ["its own colours", {}],
  ["a color", { color: "blue.9" }],
  ["its colours in style props", { bg: "white", c: "black" }],
] as const)("a Link in a tooltip with %s has the colour of the text around it", (_name, given) => {
  const label = (
    <>
      <Link data-testid="link" href="#kept">
        Autosave
      </Link>
      <Paper data-testid="paper">
        <Link data-testid="link on paper" href="#kept">
          Autosave
        </Link>
      </Paper>
    </>
  );
  using page = tooltipPage({ ...given, label, opened: true });
  const colourOf = (name: string) => getComputedStyle(page.get(name)).color;
  expect(colourOf("link")).toBe(colourOf("tooltip"));
  expect(colourOf("link on paper")).toBe(colourOf("paper"));
});

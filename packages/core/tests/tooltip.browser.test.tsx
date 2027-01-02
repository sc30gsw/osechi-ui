import { createMemo, createSignal, Errored, flush, Loading, onCleanup, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
import {
  boxOf,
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

function errorsThrown(): readonly string[] {
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(event.message);
  };
  window.addEventListener("error", hear);
  onTestFinished(() => window.removeEventListener("error", hear));
  return thrown;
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
  timersByHand();
  using page = tooltipPage({ closeOnEscape: false });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await userEvent.keyboard("{Escape}");
  passes(2000);
  expect(page.isOpen()).toBe(true);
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

test("a tooltip that starts shown closes as a mouse that was there before leaves its target", async () => {
  using page = tooltipPage({ defaultOpened: true });
  await page.opens();
  page.get("target").dispatchEvent(new MouseEvent("mouseleave"));
  await page.closes();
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

test("a tooltip whose props come from a Show leaves with it, shown or not", async () => {
  const thrown = errorsThrown();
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

test("the target is described by the id the app gives the tooltip", async () => {
  using page = tooltipPage({ id: "tip", opened: true });
  await page.opens();
  expect(page.get("tooltip").id).toBe("tip");
  expect(page.get("target").getAttribute("aria-describedby")).toBe("tip");
});

test("multiline text wraps at 320 pixels, or at the width the app gives", async () => {
  const label = "Saves the page and all it holds. ".repeat(10);
  using page = tooltipPage({ label, multiline: true, opened: true });
  await page.opens();
  const width = () => page.get("tooltip").offsetWidth;
  const widest = Math.min(320, document.documentElement.clientWidth - 16);
  expect(width()).toBe(widest);
  page.setProps({ maw: 200 });
  expect(width()).toBe(200);
  page.setProps({ maw: undefined, w: 240 });
  expect(width()).toBe(240);
});

test("a target that gets the focus as another part of the page leaves shows its tooltip", async () => {
  const [dialog, setDialog] = createSignal(true);
  const Dialog = () => {
    onCleanup(() =>
      document
        .querySelector<HTMLElement>('[data-testid="target"]')
        ?.focus({ focusVisible: true } as FocusOptions),
    );
    return <p>Dialog</p>;
  };
  using page = shown(() => (
    <>
      <Tooltip label="Tip" data-testid="tooltip">
        <button data-testid="target" type="button">
          Target
        </button>
      </Tooltip>
      <Show when={dialog()}>
        <Dialog />
      </Show>
    </>
  ));
  setDialog(false);
  flush();
  await stateOf(page.find).opens();
});

test("a pointer that comes back after it left in time waits the whole openDelay, and moves on the target do not start it again", async () => {
  timersByHand();
  using page = tooltipPage({ openDelay: 60_000 });
  await pointerRestsOn(page.get("target"));
  passes(40_000);
  await pointerRestsAway();
  passes(10_000);
  await pointerRestsOn(page.get("target"));
  passes(30_000);
  expect(page.isOpen()).toBe(false);
  page.get("target").dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  passes(30_000);
  await page.opens();
});

test("a pointer that reaches a tooltip about to close keeps it, also with the focus on its target", async () => {
  timersByHand();
  using page = tooltipPage({ closeDelay: 60_000 });
  await tabToTheTarget(page);
  await page.opens();
  await pointerRestsOn(page.get("target"));
  await pointerRestsAway();
  passes(30_000);
  await pointerRestsOn(page.get("tooltip"));
  passes(60_000);
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a window that loses the focus keeps the tooltip, and shows none as it comes back", async () => {
  using page = tooltipPage();
  await tabToTheTarget(page);
  await page.opens();
  const target = page.get("target");
  target.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  await atRest();
  expect(page.isOpen()).toBe(true);
  page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await page.closes();
  target.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("a controlled tooltip opens once the load of its page ends, and closes at once however long one takes", async () => {
  const load = Promise.withResolvers<string>();
  const [user, setUser] = createSignal<Promise<string>>(Promise.resolve("Aya"));
  const [opened, setOpened] = createSignal(false);
  const Page = () => {
    const name = createMemo(() => user());
    return (
      <>
        <p data-testid="page">{name()}</p>
        <Tooltip label="Tip" data-testid="tooltip" opened={opened()}>
          <button type="button">Target</button>
        </Tooltip>
      </>
    );
  };
  using page = shown(() => (
    <Loading fallback="...">
      <Page />
    </Loading>
  ));
  const { isOpen, opens, closes } = stateOf(page.find);
  await expect.poll(() => page.find("page")?.textContent).toBe("Aya");
  setOpened(true);
  void setUser(() => load.promise);
  await atRest();
  expect(isOpen()).toBe(false);
  load.resolve("Bea");
  await opens();
  setOpened(false);
  void setUser(() => new Promise<string>(() => undefined));
  await closes();
  expect(page.get("page").textContent).toBe("Bea");
});

test("the focus can go on into a tooltip, which stays until the focus leaves it", async () => {
  using page = shown(() => (
    <>
      <Tooltip
        label={
          <a data-testid="link" href="#more">
            More
          </a>
        }
        data-testid="tooltip"
        withinPortal={false}
      >
        <button data-testid="target" type="button">
          Target
        </button>
      </Tooltip>
      <button data-testid="after" type="button">
        After
      </button>
    </>
  ));
  const { isOpen, opens, closes } = stateOf(page.find);
  page.get("target").focus({ focusVisible: true });
  await opens();
  page.get("link").focus();
  await atRest();
  expect(isOpen()).toBe(true);
  page.get("after").focus();
  await closes();
});

test("Escape in a Modal closes a shown tooltip and the Modal", async () => {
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
  page.get("target").focus({ focusVisible: true });
  await state.opens();
  await atRest();
  await userEvent.keyboard("{Escape}");
  await state.closes();
  await expect.poll(opened).toBe(false);
});

test("a kept tooltip starts each opening from the beginning once it has left", async () => {
  using page = tooltipPage({
    keepMounted: true,
    opened: false,
    transitionProps: { duration: 600_000 },
  });
  const startOfAnOpening = async () => {
    page.setProps({ opened: true });
    await page.opens();
    const tooltip = page.get("tooltip");
    await expect.poll(() => tooltip.getAnimations().length).toBe(2);
    for (const animation of tooltip.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    const { opacity, transform } = getComputedStyle(tooltip);
    for (const animation of tooltip.getAnimations()) animation.finish();
    await atRest();
    page.setProps({ opened: false });
    await page.closes();
    await atRest();
    return { opacity, scale: new DOMMatrix(transform).a.toFixed(3) };
  };
  const first = await startOfAnOpening();
  expect(first).toEqual({ opacity: "0", scale: "0.900" });
  expect(await startOfAnOpening()).toEqual(first);
});

test("the pointer that leaves the window from the gap hides the tooltip, and is then followed no more", async () => {
  using page = tooltipPage({ offset: 30 });
  const target = page.get("target");
  const fromTheGap = async () => {
    await userEvent.hover(target);
    await page.opens();
    await atRest();
    const { left, top, width } = boxOf(target);
    await userEvent.hover(document.documentElement, {
      position: { x: left + width / 2, y: top - 15 },
    });
    expect(page.isOpen()).toBe(true);
  };
  const isShownByTheFocus = async () => {
    await tabToTheTarget(page);
    await page.opens();
    document.body.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    document.documentElement.dispatchEvent(new MouseEvent("mouseleave"));
    await atRest();
    expect(page.isOpen()).toBe(true);
    target.blur();
    await page.closes();
  };
  await fromTheGap();
  document.documentElement.dispatchEvent(new MouseEvent("mouseleave"));
  await page.closes();
  await isShownByTheFocus();
  await pointerRestsAway();
  await fromTheGap();
  await pointerRestsAway();
  await page.closes();
  await isShownByTheFocus();
});

test("with interactive false the pointer on a part of the tooltip that takes it changes nothing", async () => {
  using page = tooltipPage({
    defaultOpened: true,
    interactive: false,
    label: (
      <span data-testid="taking" style={{ "pointer-events": "auto" }}>
        More
      </span>
    ),
  });
  await page.opens();
  await atRest();
  await pointerRestsOn(page.get("taking"));
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("the target keeps its own type, id, role and tabindex, and gets none", async () => {
  using page = shown(() => (
    <>
      <Tooltip label="Tip">
        <button data-testid="submits">Send</button>
      </Tooltip>
      <Tooltip label="Tip">
        <a data-testid="typed" href="#report" type="application/pdf">
          Report
        </a>
      </Tooltip>
    </>
  ));
  await atRest();
  const written = (name: string) =>
    ["type", "id", "role", "tabindex"].map((attribute) => page.get(name).getAttribute(attribute));
  expect(written("submits")).toEqual([null, null, null, null]);
  expect(written("typed")).toEqual(["application/pdf", null, null, null]);
});

test("a tooltip that leaves the page with the pointer on it and the focus in it hears neither any more", async () => {
  const thrown = errorsThrown();
  const [user, setUser] = createSignal<{ readonly delay: number }>();
  using page = shown(() => (
    <Show when={user()}>
      {(given) => (
        <Tooltip
          closeDelay={given().delay}
          closeOnEscape={given().delay > 0}
          data-testid="tooltip"
          defaultOpened
          label={
            <a data-testid="link" href="#more">
              More
            </a>
          }
          withinPortal={false}
        >
          <button type="button">Save</button>
        </Tooltip>
      )}
    </Show>
  ));
  setUser({ delay: 10 });
  flush();
  await stateOf(page.find).opens();
  await atRest();
  await pointerRestsOn(page.get("tooltip"));
  page.get("link").focus();
  setUser(undefined);
  flush();
  await pointerRestsAway();
  await atRest();
  expect(page.find("tooltip")).toBeNull();
  expect(thrown).toEqual([]);
});

test("the pointer that leaves the target of a tooltip with no place to render yet closes it without an error", async () => {
  const thrown = errorsThrown();
  const load = Promise.withResolvers<string>();
  const Later = () => {
    const text = createMemo(() => load.promise);
    return <>{text()}</>;
  };
  using page = tooltipPage({
    label: (
      <Loading fallback={null}>
        <Later />
      </Loading>
    ),
    portalProps: { target: "#nowhere" },
  });
  await pointerRestsOn(page.get("target"));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(thrown).toEqual([]);
});

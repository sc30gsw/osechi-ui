import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import type { OsechiTheme, TooltipGroupProps } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import {
  library,
  pointerRestsAway,
  pointerRestsOn,
  shown,
  stateOf,
} from "#/tests/tooltip-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { OsechiProvider, Tooltip } = library;

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  onTestFinished(() => void vi.useRealTimers());
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const passes = (milliseconds: number) => void vi.advanceTimersByTime(milliseconds);

const target = (name: string, left: number) => (
  <button
    data-testid={name}
    style={{ position: "absolute", left: `${left}px`, top: "200px", width: "80px" }}
    type="button"
  >
    {name}
  </button>
);

function twoTargets(given: TooltipGroupProps) {
  const page = shown(() => (
    <Tooltip.Group {...given}>
      <Tooltip label="Bold" data-testid="bold-tooltip" openDelay={1} closeDelay={1}>
        {target("bold", 60)}
      </Tooltip>
      <div>
        <Tooltip label="Italic" data-testid="italic-tooltip">
          {target("italic", 220)}
        </Tooltip>
      </div>
    </Tooltip.Group>
  ));
  return {
    get: page.get,
    bold: stateOf(page.find, "bold-tooltip"),
    italic: stateOf(page.find, "italic-tooltip"),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("the first tooltip waits the group's openDelay, and the next one opens at once as the first closes", async () => {
  using page = twoTargets({ openDelay: 60_000, closeDelay: 40_000 });
  await pointerRestsOn(page.get("bold"));
  passes(30_000);
  expect(page.bold.isOpen()).toBe(false);
  passes(30_000);
  await page.bold.opens();
  await pointerRestsOn(page.get("italic"));
  passes(0);
  await page.italic.opens();
  await page.bold.closes();
});

test("the last tooltip waits the group's closeDelay, and after it the group's openDelay holds again", async () => {
  using page = twoTargets({ openDelay: 60_000, closeDelay: 40_000 });
  await pointerRestsOn(page.get("bold"));
  passes(60_000);
  await page.bold.opens();
  await pointerRestsAway();
  passes(20_000);
  expect(page.bold.isOpen()).toBe(true);
  passes(20_000);
  await page.bold.closes();
  passes(1);
  await pointerRestsOn(page.get("italic"));
  passes(30_000);
  expect(page.italic.isOpen()).toBe(false);
  passes(30_000);
  await page.italic.opens();
});

test("a tooltip that still waits as another of its group opens does not take its place", async () => {
  using page = twoTargets({ openDelay: 60_000 });
  await pointerRestsOn(page.get("bold"));
  page.get("italic").focus({ focusVisible: true });
  await page.italic.opens();
  passes(60_000);
  await atRest();
  expect(page.italic.isOpen()).toBe(true);
  expect(page.bold.isOpen()).toBe(false);
});

function nestedTargets(openDelay = 500) {
  const page = shown(() => (
    <Tooltip.Group openDelay={openDelay}>
      <Tooltip label="Third" data-testid="third-tooltip">
        {target("third", 400)}
      </Tooltip>
      <Tooltip label="Card" data-testid="card-tooltip">
        <div
          data-testid="card"
          role="group"
          aria-label="Card"
          style={{ width: "300px", height: "300px" }}
        >
          <Tooltip label="Button" data-testid="button-tooltip">
            {target("button", 60)}
          </Tooltip>
        </div>
      </Tooltip>
    </Tooltip.Group>
  ));
  return {
    get: page.get,
    third: stateOf(page.find, "third-tooltip"),
    card: stateOf(page.find, "card-tooltip"),
    button: stateOf(page.find, "button-tooltip"),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test.for([0, 500])(
  "of two targets of a group inside each other, the inner one shows its tooltip and keeps it as the pointer moves, with an openDelay of %s",
  async (openDelay) => {
    using page = nestedTargets(openDelay);
    await pointerRestsOn(page.get("button"));
    passes(openDelay);
    await page.button.opens();
    page.get("button").dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    await atRest();
    expect(page.button.isOpen()).toBe(true);
    expect(page.card.isOpen()).toBe(false);
    page.get("card").dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    await page.card.opens();
  },
);

test("a focus on another target ends the wait of both targets under the pointer", async () => {
  using page = nestedTargets();
  await pointerRestsOn(page.get("button"));
  page.get("third").focus({ focusVisible: true });
  await page.third.opens();
  passes(500);
  await atRest();
  expect(page.third.isOpen()).toBe(true);
  expect(page.card.isOpen()).toBe(false);
  expect(page.button.isOpen()).toBe(false);
});

test("with no delay given a group opens and closes its tooltips at once, over the delays of each", async () => {
  using page = twoTargets({});
  await pointerRestsOn(page.get("bold"));
  passes(0);
  await page.bold.opens();
  await pointerRestsAway();
  passes(0);
  await page.bold.closes();
});

test("a group follows the delay the provider's theme gives, changes and removes", async () => {
  const waits = (openDelay: number): OsechiTheme => ({
    components: { TooltipGroup: Tooltip.Group.extend({ defaultProps: { openDelay } }) },
  });
  const [theme, setTheme] = createSignal(waits(60_000));
  using page = shown(() => (
    <OsechiProvider theme={theme()}>
      <Tooltip.Group>
        <Tooltip label="Bold" data-testid="bold-tooltip" transitionProps={{ duration: 0 }}>
          {target("bold", 60)}
        </Tooltip>
      </Tooltip.Group>
    </OsechiProvider>
  ));
  const { isOpen, opens, closes } = stateOf(page.find, "bold-tooltip");
  for (const [given, wait] of [
    [waits(60_000), 60_000],
    [waits(20_000), 20_000],
    [{}, 0],
  ] as const) {
    setTheme(given);
    flush();
    await pointerRestsOn(page.get("bold"));
    if (wait > 0) {
      passes(wait / 2);
      expect(isOpen(), `before ${wait}`).toBe(false);
      passes(wait / 2);
    }
    await opens();
    await pointerRestsAway();
    await closes();
    passes(1);
  }
});

test("a tooltip that its app takes over leaves the group: the next one waits, and it is closed when the app lets go", async () => {
  const [held, setHeld] = createSignal<boolean | undefined>(undefined);
  using page = shown(() => (
    <Tooltip.Group openDelay={60_000}>
      <Tooltip label="Bold" data-testid="bold-tooltip" opened={held()}>
        {target("bold", 60)}
      </Tooltip>
      <Tooltip label="Italic" data-testid="italic-tooltip">
        {target("italic", 220)}
      </Tooltip>
    </Tooltip.Group>
  ));
  const bold = stateOf(page.find, "bold-tooltip");
  const italic = stateOf(page.find, "italic-tooltip");
  await pointerRestsOn(page.get("bold"));
  passes(60_000);
  await bold.opens();
  setHeld(false);
  flush();
  await bold.closes();
  passes(1000);
  await pointerRestsOn(page.get("italic"));
  passes(20_000);
  expect(italic.isOpen()).toBe(false);
  passes(40_000);
  await italic.opens();
  setHeld(undefined);
  flush();
  passes(1000);
  expect(bold.isOpen()).toBe(false);
});

test("a tooltip that starts shown closes as another one of its group shows", async () => {
  using page = shown(() => (
    <Tooltip.Group>
      <Tooltip label="Bold" data-testid="bold-tooltip" defaultOpened>
        {target("bold", 60)}
      </Tooltip>
      <Tooltip label="Italic" data-testid="italic-tooltip">
        {target("italic", 220)}
      </Tooltip>
    </Tooltip.Group>
  ));
  await stateOf(page.find, "bold-tooltip").opens();
  await pointerRestsOn(page.get("italic"));
  await stateOf(page.find, "italic-tooltip").opens();
  await stateOf(page.find, "bold-tooltip").closes();
});

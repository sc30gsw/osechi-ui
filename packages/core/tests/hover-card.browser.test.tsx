import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { server, userEvent } from "vite-plus/test/browser";
import type { HoverCardProps, OsechiTheme } from "#/src/index.ts";
import { atRest, endsByHand, framesDrawn } from "#/tests/moments.ts";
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

const { HoverCard, Link, Modal, OsechiProvider, Popover } = library;
const { createAgent } = await import("#/dist/headless.js");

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

const atOnce = { transitionProps: { duration: 0 } } as const;

const personsName = { width: "100px", height: "40px" } as const;

function cardPage(given: HoverCardProps = {}, content?: () => JSX.Element) {
  const [props, setProps] = createSignal(given);
  const [hasTarget, setHasTarget] = createSignal(true);
  const said: string[] = [];
  const says = (what: string) => () => void said.push(what);
  const page = shown(() => (
    <>
      <button data-testid="before" type="button">
        Before
      </button>
      <div style={{ position: "absolute", left: "150px", top: "120px" }}>
        <HoverCard
          closeDelay={0}
          {...atOnce}
          onOpen={says("open")}
          onClose={says("close")}
          onDismiss={says("dismiss")}
          {...props()}
        >
          <HoverCard.Target>
            <button data-testid="target" style={personsName} hidden={!hasTarget()} type="button">
              Hana Sato
            </button>
          </HoverCard.Target>
          <HoverCard.Dropdown data-testid="card">
            <p style={{ width: "160px", margin: 0 }}>Designer</p>
            <a data-testid="profile" href="#profile">
              Profile
            </a>{" "}
            <button data-testid="follow" type="button" onClick={says("follow")}>
              Follow
            </button>
            {content?.()}
          </HoverCard.Dropdown>
        </HoverCard>
      </div>
      <button data-testid="after" type="button">
        After
      </button>
    </>
  ));
  return {
    ...page,
    said,
    setProps: (next: HoverCardProps) => {
      setProps((held) => ({ ...held, ...next }));
      flush();
    },
    hideTarget: () => {
      setHasTarget(false);
      flush();
    },
    ...stateOf(page.find, "card"),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

type Page = ReturnType<typeof cardPage>;

const boxOf = (element: Element) => element.getBoundingClientRect();

const reachesLinks = (keys: string) =>
  userEvent.keyboard(server.browser === "webkit" ? `{Alt>}${keys}{/Alt}` : keys);
const pressTab = () => reachesLinks("{Tab}");

async function tabFromBefore(page: Page) {
  page.get("before").focus();
  await userEvent.keyboard("{Tab}");
}

async function tabToTheTarget(page: Page) {
  await tabFromBefore(page);
  expect(document.activeElement).toBe(page.get("target"));
}

function tap(element: Element) {
  const touch = { bubbles: true, pointerType: "touch" } as const;
  const { left, top, width, height } = boxOf(element);
  const at = { bubbles: true, clientX: left + width / 2, clientY: top + height / 2 };
  const before = [...document.querySelectorAll('[data-testid="target"], [data-testid="card"]')];
  element.dispatchEvent(new PointerEvent("pointerdown", touch));
  for (const part of before) {
    if (part.contains(element)) {
      part.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "touch" }));
      part.dispatchEvent(new MouseEvent("mouseenter", at));
    } else {
      part.dispatchEvent(new PointerEvent("pointerleave", { pointerType: "touch" }));
      part.dispatchEvent(new MouseEvent("mouseleave", at));
    }
  }
  element.dispatchEvent(new MouseEvent("mousemove", at));
  element.dispatchEvent(new MouseEvent("mousedown", at));
  element.dispatchEvent(new MouseEvent("click", at));
  flush();
}

test("the pointer opens the card under its target and closes it as it leaves, with one call each", async () => {
  using page = cardPage();
  const target = page.get("target");
  expect(page.find("card")).toBeNull();
  expect(target.getAttribute("aria-haspopup")).toBe("dialog");
  expect(target.getAttribute("aria-expanded")).toBe("false");
  await pointerRestsOn(target);
  await page.opens();
  await atRest();
  const card = page.get("card");
  expect(boxOf(card).top - boxOf(target).bottom).toBeCloseTo(8, 0);
  expect(card.getAttribute("role")).toBe("dialog");
  expect(target.getAttribute("aria-expanded")).toBe("true");
  expect(target.getAttribute("aria-controls")).toBe(card.id);
  await pointerRestsAway();
  await page.closes();
  await expect.poll(() => page.find("card")).toBeNull();
  expect(page.said).toEqual(["open", "close"]);
});

test("openDelay and closeDelay wait, and a pointer that leaves or comes back in time changes nothing", async () => {
  timersByHand();
  using page = cardPage({ openDelay: 60_000, closeDelay: 40_000 });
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
  await pointerRestsOn(page.get("target"));
  passes(40_000);
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  passes(40_000);
  await page.closes();
  expect(page.said).toEqual(["open", "close"]);
});

test("the card closes 150 milliseconds after the pointer left, unless closeDelay is given", async () => {
  timersByHand();
  using page = cardPage({ closeDelay: undefined });
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await pointerRestsAway();
  passes(140);
  expect(page.isOpen()).toBe(true);
  passes(10);
  await page.closes();
});

test("the pointer has closeDelay to reach the card, which then stays until the pointer left it for as long", async () => {
  timersByHand();
  using page = cardPage({ closeDelay: 600_000, offset: 30 });
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await pointerRestsAway();
  passes(300_000);
  await pointerRestsOn(page.get("card"));
  passes(600_000);
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  passes(300_000);
  expect(page.isOpen()).toBe(true);
  passes(300_000);
  await page.closes();
});

test("interactive keeps the card while the pointer crosses the gap to it, however slowly, and nothing else does", async () => {
  using page = cardPage({ interactive: true, offset: 40 });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  const { left, width, bottom } = boxOf(page.get("target"));
  const inTheGap = { x: left + width / 2, y: bottom + 20 };
  await userEvent.hover(document.documentElement, { position: inTheGap });
  await atRest();
  expect(page.isOpen()).toBe(true);
  await pointerRestsOn(page.get("card"));
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  await page.closes();
  page.setProps({ interactive: false });
  await userEvent.hover(page.get("target"));
  await page.opens();
  await atRest();
  await userEvent.hover(document.documentElement, { position: inTheGap });
  await page.closes();
});

test("focus from the keyboard opens the card at once and focus that goes on closes it, whatever the delays are", async () => {
  using page = cardPage({ openDelay: 600_000, closeDelay: 600_000 });
  await tabToTheTarget(page);
  await page.opens();
  page.get("after").focus();
  await page.closes();
});

test("focus from a press opens nothing, and neither does focus with events.focus false", async () => {
  using page = cardPage({ events: { hover: false } });
  await userEvent.hover(page.get("target"));
  await userEvent.click(page.get("target"));
  await atRest();
  expect(page.isOpen()).toBe(false);
  page.setProps({ events: { focus: false } });
  await pointerRestsAway();
  await tabToTheTarget(page);
  expect(page.isOpen()).toBe(false);
  await pointerRestsOn(page.get("target"));
  await page.opens();
});

test.for([true, false])(
  "Tab goes from the target through the links of the card and on to what follows the target, with withinPortal %s",
  async (withinPortal) => {
    using page = cardPage({ withinPortal });
    await tabToTheTarget(page);
    await page.opens();
    await pressTab();
    expect(document.activeElement).toBe(page.get("profile"));
    expect(page.isOpen()).toBe(true);
    await reachesLinks("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("target"));
    expect(page.isOpen()).toBe(true);
    await pressTab();
    await pressTab();
    expect(document.activeElement).toBe(page.get("follow"));
    await pressTab();
    expect(document.activeElement).toBe(page.get("after"));
    await page.closes();
    expect(page.said).toEqual(["open", "close"]);
  },
);

test("Tab that leaves the card of the last target of the page does not come back into it", async () => {
  using page = cardPage();
  page.get("after").remove();
  await tabToTheTarget(page);
  await page.opens();
  for (const _press of ["to the link", "to the button", "on"]) await pressTab();
  await page.closes();
  expect(page.said).toEqual(["open", "close"]);
});

test("a card with the focus stays as the pointer comes and goes, and closes as the focus leaves it", async () => {
  using page = cardPage();
  await tabToTheTarget(page);
  await page.opens();
  await pointerRestsOn(page.get("target"));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
  await pressTab();
  await pointerRestsOn(page.get("card"));
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
  page.get("after").focus();
  await page.closes();
});

test("Escape closes the card wherever the focus is, tells onDismiss once, and it opens again once the pointer came back", async () => {
  using page = cardPage();
  await pointerRestsOn(page.get("target"));
  await page.opens();
  page.get("after").focus();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(page.said).toEqual(["open", "dismiss", "close"]);
  await pointerRestsAway();
  await pointerRestsOn(page.get("target"));
  await page.opens();
});

test("Escape in the card gives the focus back to the target, and the card stays closed", async () => {
  using page = cardPage();
  await tabToTheTarget(page);
  await page.opens();
  await pressTab();
  await userEvent.keyboard("{Escape}");
  await page.closes();
  await atRest();
  expect(document.activeElement).toBe(page.get("target"));
  expect(page.isOpen()).toBe(false);
  expect(page.said.filter((what) => what === "dismiss")).toHaveLength(1);
});

test("closeOnEscape false keeps the card at Escape", async () => {
  using page = cardPage({ closeOnEscape: false });
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await userEvent.keyboard("{Escape}");
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a press outside closes the card and tells onDismiss once, and closeOnClickOutside false keeps it", async () => {
  using page = cardPage({ initiallyOpened: true });
  await page.opens();
  await userEvent.click(page.get("follow"));
  expect(page.isOpen()).toBe(true);
  page.said.length = 0;
  page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await page.closes();
  page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  expect(page.said).toEqual(["dismiss", "close"]);
  using kept = cardPage({ initiallyOpened: true, closeOnClickOutside: false });
  await kept.opens();
  kept.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await atRest();
  expect(kept.isOpen()).toBe(true);
});

test("a tap opens nothing unless events.touch is on", async () => {
  using page = cardPage();
  tap(page.get("target"));
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("with events.touch a tap opens the card at once, one in it presses its button and leaves it open, and one outside closes it", async () => {
  using page = cardPage({ events: { touch: true }, openDelay: 600_000, closeDelay: 600_000 });
  tap(page.get("target"));
  await page.opens();
  tap(page.get("target"));
  await atRest();
  expect(page.isOpen()).toBe(true);
  tap(page.get("follow"));
  await atRest();
  expect(page.said).toContain("follow");
  expect(page.isOpen()).toBe(true);
  tap(page.get("after"));
  await page.closes();
  tap(page.get("target"));
  await page.opens();
});

test("role tooltip describes the target with the open card, beside what it says already, and has no dialog's attributes", async () => {
  using page = cardPage({ role: "tooltip", id: "person" });
  const target = page.get("target");
  target.setAttribute("aria-describedby", "more");
  expect(target.hasAttribute("aria-haspopup")).toBe(false);
  expect(target.hasAttribute("aria-expanded")).toBe(false);
  await pointerRestsOn(target);
  await page.opens();
  expect(page.get("card").getAttribute("role")).toBe("tooltip");
  expect(page.get("card").id).toBe("person-dropdown");
  await expect.poll(() => target.getAttribute("aria-describedby")).toBe("more person-dropdown");
  await pointerRestsAway();
  await page.closes();
  expect(target.getAttribute("aria-describedby")).toBe("more");
});

test.for(["dialog", "tooltip"] as const)("withRoles false leaves role %s out", async (role) => {
  using page = cardPage({ role, withRoles: false });
  await pointerRestsOn(page.get("target"));
  await page.opens();
  expect(page.get("card").hasAttribute("role")).toBe(false);
  for (const name of ["aria-haspopup", "aria-expanded", "aria-controls", "aria-describedby"]) {
    expect(page.get("target").hasAttribute(name), name).toBe(false);
  }
});

test("returnFocus gives the focus back only while events.focus is off", async () => {
  using page = cardPage({ returnFocus: true, trapFocus: true, events: { focus: false } });
  page.get("target").focus();
  await pointerRestsOn(page.get("target"));
  await expect.poll(() => page.get("card").contains(document.activeElement)).toBe(true);
  page.get("before").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await page.closes();
  await expect.poll(() => document.activeElement).toBe(page.get("target"));
});

test("returnFocus leaves the focus where it is while focus opens the card, which stays closed", async () => {
  using page = cardPage({ returnFocus: true, trapFocus: true });
  await tabFromBefore(page);
  await expect.poll(() => page.get("card").contains(document.activeElement)).toBe(true);
  page.get("before").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
  await page.closes();
  await atRest();
  expect(document.activeElement).not.toBe(page.get("target"));
  expect(page.isOpen()).toBe(false);
});

test("a card with trapFocus opened from the keyboard stays open as the focus goes in, and Tab stays inside", async () => {
  using page = cardPage({ trapFocus: true });
  await tabFromBefore(page);
  await expect.poll(() => document.activeElement).toBe(page.get("profile"));
  await userEvent.keyboard("{Tab}{Tab}");
  expect(page.get("card").contains(document.activeElement)).toBe(true);
  expect(page.isOpen()).toBe(true);
});

test("disabled shows no card", async () => {
  using page = cardPage({ disabled: true });
  await pointerRestsOn(page.get("target"));
  await atRest();
  expect(page.find("card")).toBeNull();
});

test("the card closes as its target is hidden", async () => {
  using page = cardPage({ initiallyOpened: true });
  await page.opens();
  page.hideTarget();
  await page.closes();
});

const groupOf = (given: { openDelay?: number; closeDelay?: number }) => {
  const page = shown(() => (
    <HoverCard.Group {...given}>
      {(["hana", "ren"] as const).map((name, at) => (
        <HoverCard {...atOnce} openDelay={1} closeDelay={1}>
          <HoverCard.Target>
            <button
              data-testid={name}
              style={{ position: "absolute", left: `${60 + 160 * at}px`, top: "120px" }}
              type="button"
            >
              {name}
            </button>
          </HoverCard.Target>
          <HoverCard.Dropdown data-testid={`${name}-card`}>{name}</HoverCard.Dropdown>
        </HoverCard>
      ))}
    </HoverCard.Group>
  ));
  return {
    get: page.get,
    hana: stateOf(page.find, "hana-card"),
    ren: stateOf(page.find, "ren-card"),
    [Symbol.dispose]: page[Symbol.dispose],
  };
};

test("the first card of a group waits its openDelay, the next one opens at once in its place, and the last waits its closeDelay", async () => {
  timersByHand();
  using page = groupOf({ openDelay: 60_000, closeDelay: 40_000 });
  await pointerRestsOn(page.get("hana"));
  passes(30_000);
  expect(page.hana.isOpen()).toBe(false);
  passes(30_000);
  await page.hana.opens();
  await pointerRestsOn(page.get("ren"));
  passes(0);
  await page.ren.opens();
  await page.hana.closes();
  await pointerRestsAway();
  passes(20_000);
  expect(page.ren.isOpen()).toBe(true);
  passes(20_000);
  await page.ren.closes();
});

test("of two targets of a group inside each other, the inner one keeps its card as the pointer moves", async () => {
  using page = shown(() => (
    <HoverCard.Group>
      <HoverCard {...atOnce}>
        <HoverCard.Target>
          <div
            data-testid="team"
            role="group"
            aria-label="Team"
            style={{ width: "300px", height: "300px" }}
          >
            <HoverCard {...atOnce}>
              <HoverCard.Target>
                <button data-testid="hana" type="button">
                  Hana
                </button>
              </HoverCard.Target>
              <HoverCard.Dropdown data-testid="hana-card">Hana</HoverCard.Dropdown>
            </HoverCard>
          </div>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="team-card">Team</HoverCard.Dropdown>
      </HoverCard>
    </HoverCard.Group>
  ));
  const hana = stateOf(page.find, "hana-card");
  const team = stateOf(page.find, "team-card");
  await pointerRestsOn(page.get("hana"));
  await hana.opens();
  page.get("hana").dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  await atRest();
  expect(hana.isOpen()).toBe(true);
  expect(team.isOpen()).toBe(false);
  page.get("team").dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
  await team.opens();
});

test("a group follows the delay that the provider's theme gives and removes", async () => {
  timersByHand();
  const waits: OsechiTheme = {
    components: { HoverCardGroup: HoverCard.Group.extend({ defaultProps: { openDelay: 60_000 } }) },
  };
  const [theme, setTheme] = createSignal<OsechiTheme>(waits);
  using page = shown(() => (
    <OsechiProvider theme={theme()}>
      <HoverCard.Group>
        <HoverCard {...atOnce}>
          <HoverCard.Target>
            <button data-testid="target" type="button">
              Target
            </button>
          </HoverCard.Target>
          <HoverCard.Dropdown data-testid="card">Card</HoverCard.Dropdown>
        </HoverCard>
      </HoverCard.Group>
    </OsechiProvider>
  ));
  const card = stateOf(page.find, "card");
  await pointerRestsOn(page.get("target"));
  passes(30_000);
  expect(card.isOpen()).toBe(false);
  await pointerRestsAway();
  setTheme({});
  flush();
  await pointerRestsOn(page.get("target"));
  passes(0);
  await card.opens();
});

test("Escape in a Modal closes the card first and the Modal at the next press", async () => {
  const [opened, setOpened] = createSignal(true);
  using page = shown(() => (
    <Modal label="Team" opened={opened()} onClose={() => setOpened(false)} {...atOnce}>
      <HoverCard {...atOnce}>
        <HoverCard.Target>
          <button data-testid="target" type="button">
            Hana Sato
          </button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="card">Designer</HoverCard.Dropdown>
      </HoverCard>
    </Modal>
  ));
  const card = stateOf(page.find, "card");
  await atRest();
  page.get("target").focus({ focusVisible: true });
  await card.opens();
  await userEvent.keyboard("{Escape}");
  await card.closes();
  await atRest();
  expect(opened()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(opened).toBe(false);
});

test("a target that the app takes away closes the card, and the one that replaces it opens it", async () => {
  const [version, setVersion] = createSignal(1);
  using page = shown(() => (
    <HoverCard {...atOnce} initiallyOpened>
      <HoverCard.Target>
        <Show when={version()} keyed>
          {(held) => (
            <Link data-testid="target" href="#hana">
              Hana {held}
            </Link>
          )}
        </Show>
      </HoverCard.Target>
      <HoverCard.Dropdown data-testid="card">Designer</HoverCard.Dropdown>
    </HoverCard>
  ));
  const card = stateOf(page.find, "card");
  await card.opens();
  setVersion(2);
  flush();
  await card.closes();
  page.get("target").focus({ focusVisible: true });
  await card.opens();
});

const pressOutside = (page: Page) =>
  void page.get("after").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));

async function agentCloses() {
  const agent = await createAgent();
  const entry = agent.snapshot().find(({ component }) => component === "popover");
  if (entry === undefined) throw new Error("the agent's snapshot has no card.");
  await Promise.race([agent.act({ steps: [{ ref: entry.ref, action: "close" }] }), framesDrawn()]);
}

test.for([
  ["a press outside", pressOutside],
  ["an agent", agentCloses],
] as const)("a card that %s closed opens again as the focus comes", async ([, closesIt]) => {
  using page = cardPage({ initiallyOpened: true });
  await page.opens();
  await closesIt(page);
  await page.closes();
  await tabToTheTarget(page);
  await page.opens();
});

test("a press outside that an element keeps to itself closes the card only with clickOutsideCapture", async () => {
  using page = cardPage({ initiallyOpened: true });
  page.get("after").addEventListener("pointerdown", (event) => event.stopPropagation());
  await page.opens();
  pressOutside(page);
  await atRest();
  expect(page.isOpen()).toBe(true);
  page.setProps({ clickOutsideCapture: true });
  pressOutside(page);
  await page.closes();
});

const noteField = () => <input data-testid="note" data-autofocus aria-label="Note" />;

test("a card whose trapFocus took the focus into a text field closes as the mouse leaves, unless the user types in it", async () => {
  using page = cardPage({ trapFocus: true }, noteField);
  await pointerRestsOn(page.get("target"));
  await expect.poll(() => document.activeElement === page.find("note")).toBe(true);
  await pointerRestsAway();
  await page.closes();
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await expect.poll(() => document.activeElement === page.find("note")).toBe(true);
  await userEvent.keyboard("a");
  await pointerRestsAway();
  await atRest();
  expect(page.isOpen()).toBe(true);
});

test("a target of a disabled card leaves the open card of its group as it is and says nothing of its own", async () => {
  const said: string[] = [];
  using page = shown(() => (
    <HoverCard.Group closeDelay={endsByHand}>
      {(["hana", "ren"] as const).map((name, at) => (
        <HoverCard {...atOnce} disabled={name === "ren"} onOpen={() => void said.push(name)}>
          <HoverCard.Target>
            <button
              data-testid={name}
              style={{ position: "absolute", left: `${60 + 160 * at}px`, top: "120px" }}
              type="button"
            >
              {name}
            </button>
          </HoverCard.Target>
          <HoverCard.Dropdown data-testid={`${name}-card`}>{name}</HoverCard.Dropdown>
        </HoverCard>
      ))}
    </HoverCard.Group>
  ));
  const hana = stateOf(page.find, "hana-card");
  await pointerRestsOn(page.get("hana"));
  await hana.opens();
  await pointerRestsOn(page.get("ren"));
  await atRest();
  expect(hana.isOpen()).toBe(true);
  expect(said).toEqual(["hana"]);
  expect(page.get("ren").getAttribute("aria-expanded")).toBe("false");
  expect(page.get("ren").hasAttribute("aria-controls")).toBe(false);
});

test("a disabled card that starts open leaves its group alone, and takes the place of the open one once it is enabled", async () => {
  timersByHand();
  const [disabled, setDisabled] = createSignal(true);
  using page = shown(() => (
    <HoverCard.Group openDelay={60_000} closeDelay={40_000}>
      <HoverCard {...atOnce} initiallyOpened>
        <HoverCard.Target>
          <button data-testid="hana" type="button">
            Hana
          </button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="hana-card">Hana</HoverCard.Dropdown>
      </HoverCard>
      <HoverCard {...atOnce} disabled={disabled()} initiallyOpened>
        <HoverCard.Target>
          <button data-testid="ren" type="button">
            Ren
          </button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="ren-card">Ren</HoverCard.Dropdown>
      </HoverCard>
    </HoverCard.Group>
  ));
  const hana = stateOf(page.find, "hana-card");
  const ren = stateOf(page.find, "ren-card");
  await hana.opens();
  await framesDrawn();
  expect(hana.isOpen()).toBe(true);
  expect(ren.isOpen()).toBe(false);
  setDisabled(false);
  flush();
  await ren.opens();
  await hana.closes();
});

test("a disabled card that starts open does not take away the openDelay of its group", async () => {
  timersByHand();
  using page = shown(() => (
    <HoverCard.Group openDelay={60_000}>
      {(["hana", "ren"] as const).map((name) => (
        <HoverCard {...atOnce} disabled={name === "ren"} initiallyOpened={name === "ren"}>
          <HoverCard.Target>
            <button data-testid={name} type="button">
              {name}
            </button>
          </HoverCard.Target>
          <HoverCard.Dropdown data-testid={`${name}-card`}>{name}</HoverCard.Dropdown>
        </HoverCard>
      ))}
    </HoverCard.Group>
  ));
  const hana = stateOf(page.find, "hana-card");
  await pointerRestsOn(page.get("hana"));
  passes(30_000);
  await framesDrawn();
  expect(hana.isOpen()).toBe(false);
  passes(30_000);
  await hana.opens();
});

test("a card that is disabled while it is open closes, and stays closed once it is enabled", async () => {
  using page = cardPage();
  await pointerRestsOn(page.get("target"));
  await page.opens();
  page.setProps({ disabled: true });
  await page.closes();
  expect(page.said).toEqual(["open", "close"]);
  expect(page.get("target").getAttribute("aria-expanded")).toBe("false");
  await pointerRestsAway();
  page.setProps({ disabled: false });
  await atRest();
  expect(page.isOpen()).toBe(false);
  await pointerRestsOn(page.get("target"));
  await page.opens();
});

test("a card that starts open and disabled says it is closed, and shows once it is enabled", async () => {
  using page = cardPage({ initiallyOpened: true, disabled: true });
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(page.get("target").getAttribute("aria-expanded")).toBe("false");
  page.setProps({ disabled: false });
  await page.opens();
});

test("Shift+Tab goes back out of the card of a target that takes no focus", async () => {
  using page = shown(() => (
    <>
      <button data-testid="before" type="button">
        Before
      </button>
      <HoverCard {...atOnce} initiallyOpened>
        <HoverCard.Target>
          <span data-testid="target" role="img" aria-label="Hana Sato">
            H
          </span>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="card">
          <button data-testid="follow" type="button">
            Follow
          </button>
        </HoverCard.Dropdown>
      </HoverCard>
    </>
  ));
  await stateOf(page.find, "card").opens();
  page.get("follow").focus({ focusVisible: true });
  await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
  expect(document.activeElement).toBe(page.get("before"));
});

test("Escape closes the card in a card first, with the focus in neither", async () => {
  using page = cardPage({ initiallyOpened: true }, () => (
    <HoverCard {...atOnce} closeDelay={0}>
      <HoverCard.Target>
        <span data-testid="team" role="img" aria-label="Team">
          T
        </span>
      </HoverCard.Target>
      <HoverCard.Dropdown data-testid="team-card">Calendar</HoverCard.Dropdown>
    </HoverCard>
  ));
  const team = stateOf(page.find, "team-card");
  await page.opens();
  await pointerRestsOn(page.get("team"));
  await team.opens();
  await userEvent.keyboard("{Escape}");
  await team.closes();
  await atRest();
  expect(page.isOpen()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await page.closes();
});

function joinButton() {
  const [joins, setJoins] = createSignal(0);
  return {
    replaceIt: () => {
      setJoins((before) => before + 1);
      flush();
    },
    view: () => (
      <Show when={`Join ${joins()}`} keyed>
        {(name) => (
          <button data-testid="join" type="button" onClick={() => setJoins((before) => before + 1)}>
            {name}
          </button>
        )}
      </Show>
    ),
  };
}

test("a pressed button that the app replaces leaves the card open under the mouse, and it closes as the mouse leaves", async () => {
  using page = cardPage({}, joinButton().view);
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await atRest();
  await userEvent.click(page.get("join"));
  await expect.poll(() => page.get("join").textContent).toBe("Join 1");
  await atRest();
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  await page.closes();
});

test("a focused button that the app replaces leaves a card from the keyboard open under the mouse, and it closes as the mouse leaves", async () => {
  const join = joinButton();
  using page = cardPage({}, join.view);
  await tabToTheTarget(page);
  await page.opens();
  await atRest();
  await pointerRestsOn(page.get("card"));
  page.get("join").focus({ focusVisible: true });
  join.replaceIt();
  await atRest();
  expect(page.isOpen()).toBe(true);
  await pointerRestsAway();
  await page.closes();
});

test.for([0, 50])(
  "Escape after a press in a card from the mouse gives the focus to the target, which stays closed, with an exit of %i ms",
  async (exitDuration) => {
    using page = cardPage({ transitionProps: { duration: 0, exitDuration } });
    await pointerRestsOn(page.get("target"));
    await page.opens();
    await atRest();
    await userEvent.click(page.get("follow"));
    page.get("follow").focus();
    await userEvent.keyboard("{Escape}");
    await page.closes();
    await expect.poll(() => page.find("card")).toBeNull();
    expect(document.activeElement).toBe(page.get("target"));
    expect(page.isOpen()).toBe(false);
  },
);

const sizes = (checked: string) => () => (
  <fieldset>
    {["small", "medium", "large"].map((size) => (
      <label>
        <input data-testid={size} type="radio" name="size" checked={size === checked} />
        {size}
      </label>
    ))}
  </fieldset>
);

test("Tab stops at the checked radio of a group at the end of the card, then goes on after the target", async () => {
  using page = cardPage({}, sizes("medium"));
  await tabToTheTarget(page);
  await page.opens();
  for (const at of ["profile", "follow", "medium", "after"]) {
    await pressTab();
    expect(document.activeElement).toBe(page.get(at));
  }
  await page.closes();
});

test("trapFocus from the theme's Popover keeps Tab in the card", async () => {
  const theme: OsechiTheme = {
    components: { Popover: Popover.extend({ defaultProps: { trapFocus: true } }) },
  };
  using page = shown(() => (
    <OsechiProvider theme={theme}>
      <HoverCard {...atOnce}>
        <HoverCard.Target>
          <button data-testid="target" type="button">
            Hana Sato
          </button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="card">
          <button data-testid="follow" type="button">
            Follow
          </button>
          <button data-testid="write" type="button">
            Write
          </button>
        </HoverCard.Dropdown>
      </HoverCard>
      <button data-testid="after" type="button">
        After
      </button>
    </OsechiProvider>
  ));
  page.get("target").focus({ focusVisible: true });
  await expect.poll(() => document.activeElement === page.find("follow")).toBe(true);
  for (const at of ["write", "follow"]) {
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get(at));
  }
});

test("a card that is on its way out takes no press, which goes to the page under it, and stays closed", async () => {
  using page = cardPage({ transitionProps: { duration: 0, exitDuration: endsByHand } });
  await pointerRestsOn(page.get("target"));
  await page.opens();
  await atRest();
  const { left, top } = boxOf(page.get("card"));
  await userEvent.keyboard("{Escape}");
  await page.closes();
  const pressed: (EventTarget | null)[] = [];
  const hears = ({ target }: Event) => void pressed.push(target);
  document.addEventListener("mousedown", hears, { once: true });
  onTestFinished(() => document.removeEventListener("mousedown", hears));
  await userEvent.click(document.documentElement, { position: { x: left + 20, y: top + 20 } });
  expect(page.find("card")?.hasAttribute("data-ending-style")).toBe(true);
  expect(pressed).toHaveLength(1);
  expect(pressed.some((at) => at instanceof Node && page.get("card").contains(at))).toBe(false);
  await framesDrawn();
  expect(page.isOpen()).toBe(false);
});

test("a card in a Popover.Group closes as a Popover of the group opens", async () => {
  const said: string[] = [];
  using page = shown(() => (
    <Popover.Group>
      <HoverCard {...atOnce} initiallyOpened onClose={() => void said.push("close")}>
        <HoverCard.Target>
          <button type="button">Hana Sato</button>
        </HoverCard.Target>
        <HoverCard.Dropdown data-testid="card">Designer</HoverCard.Dropdown>
      </HoverCard>
      <Popover {...atOnce}>
        <Popover.Target>
          <button data-testid="opener" type="button">
            Filters
          </button>
        </Popover.Target>
        <Popover.Dropdown data-testid="filters">Price</Popover.Dropdown>
      </Popover>
    </Popover.Group>
  ));
  await atRest();
  expect(stateOf(page.find, "card").isOpen()).toBe(true);
  page.get("opener").click();
  await atRest();
  expect(stateOf(page.find, "filters").isOpen()).toBe(true);
  expect(stateOf(page.find, "card").isOpen()).toBe(false);
  expect(said).toEqual(["close"]);
});

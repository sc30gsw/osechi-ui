import type { JSX } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { HoverCardProps } from "#/src/index.ts";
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

const { HoverCard } = library;

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const button = (name: string) => (
  <button data-testid={name} type="button">
    {name}
  </button>
);

const avatar = (name: string) => (
  <span data-testid={name} role="img" aria-label={name}>
    {name}
  </span>
);

const atOnce = { closeDelay: 0, transitionProps: { duration: 0 } } as const;

type Given = HoverCardProps & {
  readonly name: string;
  readonly target?: (name: string) => JSX.Element;
  readonly holds: () => JSX.Element;
};

const cardOf = ({ name, target = button, holds, ...props }: Given) => (
  <HoverCard {...atOnce} {...props}>
    <HoverCard.Target>{target(name)}</HoverCard.Target>
    <HoverCard.Dropdown data-testid={`${name}-card`}>{holds()}</HoverCard.Dropdown>
  </HoverCard>
);

function pageWith(view: () => JSX.Element) {
  const page = shown(() => (
    <>
      {button("first")}
      {button("before")}
      <div style={{ margin: "60px 150px 200px" }}>{view()}</div>
      {button("after")}
      {button("last")}
    </>
  ));
  return {
    ...page,
    card: (name: string) => stateOf(page.find, `${name}-card`),
    focus: (name: string) => page.get(name).focus({ focusVisible: true }),
    focused: () => document.activeElement?.getAttribute("data-testid"),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const pressTab = () => userEvent.keyboard("{Tab}");
const pressShiftTab = () => userEvent.keyboard("{Shift>}{Tab}{/Shift}");

function replacedButton() {
  const [version, setVersion] = createSignal(0);
  return {
    replaceIt: () => {
      setVersion((before) => before + 1);
      flush();
    },
    view: () => (
      <Show when={`Join ${version()}`} keyed>
        {(label) => (
          <button data-testid="join" type="button">
            {label}
          </button>
        )}
      </Show>
    ),
  };
}

test("with events.hover false a card closes as its focus is lost, also under the mouse", async () => {
  using page = pageWith(() =>
    cardOf({ name: "hana", events: { hover: false }, holds: () => button("follow") }),
  );
  const { opens, closes } = page.card("hana");
  page.focus("hana");
  await opens();
  await pointerRestsOn(page.get("hana-card"));
  page.focus("follow");
  page.get("follow").blur();
  await closes();
});

test("a button in the card that a key pressed, and that the app replaces and focuses again, keeps the card as the mouse leaves", async () => {
  const join = replacedButton();
  using page = pageWith(() => cardOf({ name: "hana", holds: join.view }));
  const { isOpen, opens } = page.card("hana");
  page.focus("hana");
  await opens();
  await pressTab();
  expect(page.focused()).toBe("join");
  await pointerRestsOn(page.get("hana-card"));
  join.replaceIt();
  page.focus("join");
  await pointerRestsAway();
  await atRest();
  expect(isOpen()).toBe(true);
});

const note = () => <input data-testid="note" data-autofocus aria-label="Note" />;

test("a kept card that the user typed in closes as the mouse leaves once the mouse opens it again", async () => {
  using page = pageWith(() =>
    cardOf({ name: "hana", trapFocus: true, keepMounted: true, holds: note }),
  );
  const { opens, closes } = page.card("hana");
  await pointerRestsOn(page.get("hana"));
  await opens();
  await expect.poll(page.focused).toBe("note");
  await userEvent.keyboard("a");
  await userEvent.click(document.documentElement, { position: { x: 4, y: 200 } });
  await closes();
  expect(document.activeElement).toBe(document.body);
  await pointerRestsOn(page.get("hana"));
  await opens();
  await expect.poll(page.focused).toBe("note");
  await pointerRestsAway();
  await closes();
});

test("a press of the mouse in a field that trapFocus had focused keeps the card as the mouse leaves", async () => {
  using page = pageWith(() => cardOf({ name: "hana", trapFocus: true, holds: note }));
  const { isOpen, opens } = page.card("hana");
  await pointerRestsOn(page.get("hana"));
  await opens();
  await expect.poll(page.focused).toBe("note");
  await userEvent.click(page.get("note"));
  await pointerRestsAway();
  await atRest();
  expect(isOpen()).toBe(true);
});

test("Tab from a target that the mouse pressed keeps the card as the mouse leaves", async () => {
  using page = pageWith(() => cardOf({ name: "hana", holds: () => button("follow") }));
  const { isOpen, opens } = page.card("hana");
  await userEvent.click(page.get("hana"));
  page.get("hana").focus();
  await opens();
  await pressTab();
  expect(page.focused()).toBe("follow");
  await pointerRestsAway();
  await atRest();
  expect(isOpen()).toBe(true);
});

test("Tab out of a card in place that is the last stop of a card in a portal goes on after the outer target", async () => {
  using page = pageWith(() =>
    cardOf({
      name: "team",
      holds: () => cardOf({ name: "hana", withinPortal: false, holds: () => button("follow") }),
    }),
  );
  page.focus("team");
  await page.card("team").opens();
  await pressTab();
  expect(page.focused()).toBe("hana");
  await page.card("hana").opens();
  await pressTab();
  expect(page.focused()).toBe("follow");
  await pressTab();
  expect(page.focused()).toBe("after");
  await page.card("team").closes();
});

test.for([true, false])(
  "Tab and Shift+Tab leave the card of a target that takes no focus for the stops around the target, with withinPortal %s",
  async (withinPortal) => {
    using page = pageWith(() =>
      cardOf({
        name: "hana",
        target: avatar,
        initiallyOpened: true,
        withinPortal,
        holds: () => button("follow"),
      }),
    );
    const { opens, closes } = page.card("hana");
    await opens();
    page.focus("follow");
    await pressShiftTab();
    expect(page.focused()).toBe("before");
    await closes();
    await pointerRestsOn(page.get("hana"));
    await opens();
    page.focus("follow");
    await pressTab();
    expect(page.focused()).toBe("after");
    await closes();
    await framesDrawn();
    expect(page.get("hana").hasAttribute("tabindex")).toBe(false);
  },
);

test("Escape closes the card that opened last, also once closeOnEscape of the other came on later", async () => {
  const [closeOnEscape, setCloseOnEscape] = createSignal(false);
  using page = pageWith(() => (
    <HoverCard {...atOnce} initiallyOpened closeOnEscape={closeOnEscape()}>
      <HoverCard.Target>{button("team")}</HoverCard.Target>
      <HoverCard.Dropdown data-testid="team-card">
        {cardOf({ name: "hana", target: avatar, holds: () => "Designer" })}
      </HoverCard.Dropdown>
    </HoverCard>
  ));
  const [team, hana] = [page.card("team"), page.card("hana")];
  await team.opens();
  await pointerRestsOn(page.get("hana"));
  await hana.opens();
  setCloseOnEscape(true);
  flush();
  await userEvent.keyboard("{Escape}");
  await hana.closes();
  await atRest();
  expect(team.isOpen()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await team.closes();
});

test.for([
  ["a kept card that Tab left", { keepMounted: true }],
  [
    "a card on its way out after Tab",
    { transitionProps: { duration: 0, exitDuration: endsByHand } },
  ],
] as const)("%s takes the focus again once it is open again", async ([, given]) => {
  using page = pageWith(() => cardOf({ name: "hana", ...given, holds: () => button("follow") }));
  const { opens, closes } = page.card("hana");
  page.focus("hana");
  await opens();
  await pressTab();
  await pressTab();
  expect(page.focused()).toBe("after");
  await closes();
  await framesDrawn();
  page.focus("hana");
  await opens();
  await atRest();
  await pressTab();
  expect(page.focused()).toBe("follow");
});

test("a card that Tab left takes no press on its way out and stays closed", async () => {
  using page = pageWith(() =>
    cardOf({
      name: "hana",
      transitionProps: { duration: 0, exitDuration: endsByHand },
      holds: () => button("follow"),
    }),
  );
  const { isOpen, opens, closes } = page.card("hana");
  page.focus("hana");
  await opens();
  await atRest();
  const { left, top, width, height } = page.get("hana-card").getBoundingClientRect();
  await pressTab();
  await pressTab();
  expect(page.focused()).toBe("after");
  await closes();
  await framesDrawn();
  const pressed: (EventTarget | null)[] = [];
  const hears = ({ target }: Event) => void pressed.push(target);
  document.addEventListener("mousedown", hears, { once: true });
  onTestFinished(() => document.removeEventListener("mousedown", hears));
  await userEvent.click(document.documentElement, {
    position: { x: left + width / 2, y: top + height / 2 },
  });
  await framesDrawn();
  const isInTheCard = (at: EventTarget | null) =>
    at instanceof Node && page.get("hana-card").contains(at);
  expect({ pressed: pressed.map(isInTheCard), isOpen: isOpen() }).toEqual({
    pressed: [false],
    isOpen: false,
  });
});

import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { TooltipProps } from "#/src/index.ts";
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

test("a tooltip whose target leaves the page and comes back stays hidden until the pointer comes again", async () => {
  const target = document.createElement("button");
  target.id = "comes-back";
  target.textContent = "Target";
  document.body.append(target);
  onTestFinished(() => target.remove());
  using page = shown(() => (
    <Tooltip target="#comes-back" label="Tip" data-testid="tooltip" defaultOpened />
  ));
  const { isOpen, opens, closes } = stateOf(page.find);
  await opens();
  target.remove();
  await closes();
  document.body.append(target);
  await atRest();
  expect(isOpen()).toBe(false);
  await pointerRestsOn(target);
  await opens();
});

test("a tooltip that goes to another target leaves the one before alone", async () => {
  const [target, setTarget] = createSignal<TooltipProps["target"]>("#one");
  using page = shown(() => (
    <>
      <button id="one" data-testid="one" type="button">
        One
      </button>
      <button id="two" data-testid="two" type="button">
        Two
      </button>
      <Tooltip label="Tip" data-testid="tooltip" target={target()} />
    </>
  ));
  const { isOpen, opens, closes } = stateOf(page.find);
  const showsFor = async (name: string) => {
    page.get(name).focus({ focusVisible: true });
    await opens();
    page.get(name).blur();
    await closes();
  };
  await atRest();
  await showsFor("one");
  setTarget("#two");
  flush();
  await showsFor("two");
  page.get("one").focus({ focusVisible: true });
  await atRest();
  expect(isOpen()).toBe(false);
  page.get("one").blur();
  setTarget(() => page.get("one"));
  flush();
  await showsFor("one");
});

test.for([
  ["an id", "#named", "id"],
  ["a class", ".named", "class"],
] as const)(
  "a selector of %s finds an element that is given it later",
  async ([, target, name]) => {
    using page = shown(() => (
      <>
        <button data-testid="late" type="button">
          Late
        </button>
        <Tooltip label="Tip" data-testid="tooltip" target={target} />
      </>
    ));
    await atRest();
    page.get("late").setAttribute(name, "named");
    await atRest();
    page.get("late").focus({ focusVisible: true });
    await stateOf(page.find).opens();
  },
);

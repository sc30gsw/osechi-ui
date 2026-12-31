import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { library, pointerRestsAway, shown, stateOf, tooltipPage } from "#/tests/tooltip-pages.tsx";
import { framesDrawn } from "#/tests/moments.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge, GraphState } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, recordIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");
const { Tooltip } = library;

const [graph, groupGraph] = await Promise.all([
  modelGraph("formal/tooltip/Tooltip.tla.ts"),
  modelGraph("formal/tooltip-group/TooltipGroup.tla.ts"),
]);
const where = "the tooltip replay";
const delay = 1000;
const groupMembers = ["first", "second", "third"] as const;

const eventSets: Readonly<Record<string, { hover?: boolean; focus?: boolean; click?: boolean }>> = {
  "hover and focus": {},
  hover: { focus: false },
  focus: { hover: false },
  click: { click: true, hover: true, focus: true },
  none: { hover: false, focus: false },
};

let gate: SolidDiagnosticsGate;

beforeEach(async () => {
  await pointerRestsAway();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  vi.useRealTimers();
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const is = (vars: Vars, name: string) => booleanIn(vars[name], where);

const farAway = { clientX: 1, clientY: 1 };

const pointerMoves = (target: Element) => void target.dispatchEvent(new MouseEvent("mousemove"));

function pointerEnters(target: Element): void {
  target.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
  target.dispatchEvent(new MouseEvent("mouseenter"));
}

const pointerLeaves = (target: Element) =>
  void target.dispatchEvent(new MouseEvent("mouseleave", farAway));

const pressEscape = () =>
  void document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

function ringsAsForTheKeyboard(target: HTMLElement): void {
  Object.defineProperty(target, "matches", {
    configurable: true,
    value: (selector: string) =>
      selector === ":focus-visible" || Element.prototype.matches.call(target, selector),
  });
}

function eventsNamed(name: string) {
  const events = eventSets[name];
  if (events === undefined) throw new Error(`the tooltip model has no events named ${name}.`);
  return events;
}

function modelledTooltip(start: Vars) {
  const controlled = is(start, "controlled");
  let held = is(start, "opened");
  const page = tooltipPage({
    ...(controlled ? { opened: held } : { defaultOpened: held }),
    events: eventsNamed(stringIn(start.events, where)),
    openDelay: is(start, "openDelays") ? delay : 0,
    closeDelay: is(start, "closeDelays") ? delay : 0,
    closeOnEscape: is(start, "escapeCloses"),
    closeOnClickOutside: is(start, "outsideCloses"),
    keepMounted: true,
    transitionProps: { duration: 0 },
  });
  const target = () => {
    const now = page.get("target");
    ringsAsForTheKeyboard(now);
    return now;
  };
  const agentTakes = async (action: "open" | "close") => {
    const agent = await createAgent();
    const entry = agent.snapshot().find(({ component }) => component === "tooltip");
    if (entry === undefined) throw new Error("the agent's snapshot has no tooltip.");
    await Promise.race([agent.act({ steps: [{ ref: entry.ref, action }] }), framesDrawn()]);
  };
  const steps: Readonly<Record<string, () => unknown>> = {
    pointerEnters: () => pointerEnters(target()),
    pointerMoves: () => pointerMoves(target()),
    pointerLeaves: () => pointerLeaves(target()),
    focusArrives: () => target().focus(),
    focusLeaves: () => target().blur(),
    pressTarget: () => target().click(),
    targetGoes: page.replaceTarget,
    pressOutside: () =>
      page
        .get("after")
        .dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true })),
    escape: pressEscape,
    delayEnds: () => vi.advanceTimersByTime(delay),
    agentOpens: () => agentTakes("open"),
    agentCloses: () => agentTakes("close"),
    appDisables: () => page.setProps({ disabled: true }),
    appEnables: () => page.setProps({ disabled: false }),
    appChanges: () => {
      held = !held;
      page.setProps({ opened: held });
    },
  };
  return {
    take: async ({ action, label }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      await step();
      flush();
      await Promise.resolve();
      flush();
    },
    isOpen: page.isOpen,
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const choices = ["openDelays", "closeDelays", "escapeCloses", "outsideCloses"] as const;
const settings = ["controlled", ...choices] as const;

const settingsOf = (vars: Vars) =>
  [`events ${stringIn(vars.events, where)}`, ...settings.filter((name) => is(vars, name))].join(
    ", ",
  );

function isReplayed({ vars }: GraphState): boolean {
  if (is(vars, "opened")) return false;
  const on = choices.filter((name) => is(vars, name)).length;
  if (is(vars, "controlled")) return on === choices.length;
  return on === 0 || on >= choices.length - 1;
}

const replayed = graph.initial.filter(isReplayed);

test.each(replayed.map((start) => ({ start, given: settingsOf(start.vars) })))(
  "every step the Tooltip model takes with $given shows and hides the tooltip as the model says",
  { tags: ["rule:restated-model-tooltip-tied"] },
  async ({ start }) => {
    using tooltip = modelledTooltip(start.vars);
    const taken: string[] = [];
    await takeEveryStep(graph, start, async (edge) => {
      await tooltip.take(edge);
      taken.push(edge.label);
      const after = varsOf(graph, edge.to);
      expect(tooltip.isOpen(), taken.slice(-8).join(", ")).toBe(
        is(after, "opened") && !is(after, "disabled"),
      );
    });
  },
);

function modelledGroup(start: Vars) {
  const page = shown(() => (
    <Tooltip.Group
      openDelay={is(start, "openDelays") ? delay : 0}
      closeDelay={is(start, "closeDelays") ? delay : 0}
    >
      {groupMembers.map((member) => (
        <Tooltip
          label={member}
          data-testid={`${member}-tooltip`}
          keepMounted
          transitionProps={{ duration: 0 }}
        >
          <button data-testid={member} type="button">
            {member}
          </button>
        </Tooltip>
      ))}
    </Tooltip.Group>
  ));
  const opened = () =>
    groupMembers.filter((member) => stateOf(page.find, `${member}-tooltip`).isOpen());
  const focusOn = (target: HTMLElement) => {
    ringsAsForTheKeyboard(target);
    const [open] = opened();
    if (open !== target.dataset.testid) {
      target.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    }
    target.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  };
  const steps: Readonly<Record<string, (target: HTMLElement) => unknown>> = {
    pointerEnters,
    pointerLeaves,
    focusShows: focusOn,
    escape: pressEscape,
    delayEnds: () => vi.advanceTimersByTime(delay),
  };
  return {
    take: ({ action, label, parameters }: GraphEdge) => {
      if (action === "groupRests") vi.advanceTimersByTime(0);
      else {
        const step = steps[action];
        if (step === undefined) throw new Error(`the page takes no step ${label}.`);
        step(page.get(stringIn(parameters[0], where)));
      }
      flush();
    },
    opened,
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const isAnyWaiting = (vars: Vars) =>
  Object.values(recordIn(vars.waits, where)).some((waits) => waits !== "nothing");

test(
  "every step the Tooltip group model takes shows at most the one tooltip the model says",
  { tags: ["rule:restated-model-tooltip-tied"] },
  async () => {
    for (const start of groupGraph.initial) {
      using group = modelledGroup(start.vars);
      const taken: string[] = [];
      await takeEveryStep(groupGraph, start, async (edge) => {
        group.take(edge);
        taken.push(edge.label);
        const after = varsOf(groupGraph, edge.to);
        const current = stringIn(after.current, where);
        const shows = current === "none" ? [] : [current];
        expect(group.opened(), taken.slice(-8).join(", ")).toEqual(shows);
        if (current === "none" || isAnyWaiting(after)) return;
        vi.advanceTimersByTime(delay);
        flush();
        expect(group.opened(), `${taken.slice(-8).join(", ")}, a delay`).toEqual(shows);
      });
    }
  },
);

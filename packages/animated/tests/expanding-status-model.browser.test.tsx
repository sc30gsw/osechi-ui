import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { Vars } from "../../../scripts/formal/tla-value.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { mountedOnPage } from "#/tests/support/drawn.ts";

const { ExpandingStatus } = await import("#/dist/ExpandingStatus.jsx");

await builtStylesheetLoaded();

function mountedIn(vars: Vars) {
  const owned = vars.owned === true;
  const [opened, setOpened] = createSignal(vars.opened === true);
  let asked: boolean | undefined;
  const page = mountedOnPage(() => (
    <>
      <ExpandingStatus
        transitionDuration={0}
        opened={owned ? opened() : undefined}
        defaultOpened={vars.opened === true}
        closeOnClickOutside={vars.outsideCloses === true}
        closeOnEscape={vars.escapeCloses === true}
        onOpenedChange={(next) => {
          if (owned) asked = next;
        }}
      >
        <ExpandingStatus.Target>Call 0:12</ExpandingStatus.Target>
        <ExpandingStatus.Details>
          <p>Front desk</p>
          <button type="button">Hang up</button>
        </ExpandingStatus.Details>
      </ExpandingStatus>
      <button type="button">Below</button>
    </>
  ));
  const [target, hangUp, below] = page.host.querySelectorAll("button");
  const words = page.host.querySelector("p");
  if (!target || !hangUp || !below || !words) throw new Error("A part is missing.");
  const nowhere = () => (document.activeElement as HTMLElement | null)?.blur();
  const press = (element: Element) => {
    for (const type of ["pointerdown", "pointerup"]) {
      element.dispatchEvent(new PointerEvent(type, { bubbles: true, composed: true }));
    }
    element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  };
  const answered = (change: () => void) => {
    change();
    asked = undefined;
    flush();
  };
  const steps: Readonly<Record<string, () => void>> = {
    pressTarget: () => {
      target.focus();
      press(target);
    },
    pressControl: () => {
      hangUp.focus();
      press(hangUp);
    },
    pressCard: () => {
      nowhere();
      press(words);
    },
    pressOutside: () => {
      nowhere();
      press(document.body);
    },
    pressEscape: () =>
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      ),
    goToTarget: () => target.focus(),
    goElsewhere: () => below.focus(),
    take: () => answered(() => setOpened(asked === true)),
    refuse: () => answered(() => undefined),
    write: () => answered(() => setOpened((now) => !now)),
  };
  const focus = () => {
    const active = document.activeElement;
    if (active === target) return "target";
    if (active === hangUp) return "card";
    return active === below ? "elsewhere" : "nowhere";
  };
  return {
    take: (label: string) => {
      steps[label]();
      if (asked === undefined) flush();
    },
    read: () => ({
      opened: target.getAttribute("aria-expanded") === "true",
      asked: asked === undefined ? "none" : asked ? "open" : "closed",
      focus: focus(),
    }),
    [Symbol.dispose]: page.leave,
  };
}

test(
  "an ExpandingStatus takes every step of its model from every state: whether its card is open, what its app is asked for, and where the focus is",
  { tags: ["rule:restated-model-expanding-status-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph("formal/expanding-status/ExpandingStatus.tla.ts");
    const starts = graph.initial.map((start) => ({
      start,
      reached: new Set(reachedFrom(graph, start.id)),
    }));
    const pathTo = (id: string) =>
      starts
        .filter(({ reached }) => reached.has(id))
        .map(({ start }) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const steps = [...path, edge].map(({ label }) => label);
        using status = mountedIn(varsOf(graph, start.id));
        for (const step of steps) status.take(step);
        const { opened, asked, focus } = varsOf(graph, edge.to);
        expect(status.read(), `${start.id}: ${steps.join(", ")}`).toEqual({ opened, asked, focus });
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);

import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { Vars } from "../../../scripts/formal/tla-value.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { NavLink } = library;

const model = formalModels.navLink;

function mountedIn(vars: Vars) {
  const owned = vars.owned === true;
  const [opened, setOpened] = createSignal(vars.opened === true);
  const [disabled, setDisabled] = createSignal(vars.disabled === true);
  let asked: boolean | undefined;
  let heard = "nothing";
  let stopped = false;
  let prevents = false;
  const hears = (name: string) => (event: Event) => {
    heard = name;
    if (prevents) event.preventDefault();
  };
  const page = shown(() => (
    <NavLink
      data-testid="target"
      label="Reports"
      href={vars.button === true ? undefined : "#reports"}
      opened={owned ? opened() : undefined}
      defaultOpened={vars.opened === true}
      disabled={disabled()}
      onChange={(next) => {
        if (owned) asked = next;
      }}
      onClick={hears("onClick")}
      onKeyDown={hears("onKeyDown")}
    >
      Nested links
    </NavLink>
  ));
  const target = page.get("target");
  const press = (event: Event, prevented = false) => {
    heard = "nothing";
    prevents = prevented;
    target.dispatchEvent(event);
    stopped = event.defaultPrevented;
  };
  const click = () => new MouseEvent("click", { bubbles: true, cancelable: true });
  const space = (repeat = false) =>
    new KeyboardEvent("keydown", { code: "Space", repeat, bubbles: true, cancelable: true });
  const answered = (change: () => void) => {
    change();
    asked = undefined;
    flush();
  };
  const steps: Readonly<Record<string, () => void>> = {
    click: () => press(click()),
    preventedClick: () => press(click(), true),
    space: () => press(space()),
    heldSpace: () => press(space(true)),
    preventedSpace: () => press(space(), true),
    take: () => answered(() => setOpened(asked === true)),
    refuse: () => answered(() => undefined),
    write: () => answered(() => setOpened((now) => !now)),
    switchDisabled: () => answered(() => setDisabled((now) => !now)),
  };
  return {
    take: (label: string) => steps[label](),
    read: () => {
      flush();
      return {
        opened: target.getAttribute("aria-expanded") === "true",
        disabled: target.getAttribute("aria-disabled") === "true",
        button: target.localName === "button",
        asked: asked === undefined ? "none" : asked ? "open" : "closed",
        heard,
        stopped,
      };
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test(
  "a NavLink takes every step of its model from every state: whether its nested links are open, what its app is asked for, the handler that ran, and whether the browser's own action was stopped",
  { tags: ["rule:restated-model-nav-link-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
    const reached = new Map(
      graph.initial.map((start) => [start.id, new Set(reachedFrom(graph, start.id))]),
    );
    const pathTo = (id: string) =>
      graph.initial
        .filter((start) => reached.get(start.id)?.has(id))
        .map((start) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const steps = [...path, edge].map(({ label }) => label);
        using link = mountedIn(varsOf(graph, start.id));
        for (const step of steps) link.take(step);
        const { owned: _, ...expected } = varsOf(graph, edge.to);
        expect(link.read(), `${start.id}: ${steps.join(", ")}`).toEqual(expected);
        taken += 1;
      }
    }
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);

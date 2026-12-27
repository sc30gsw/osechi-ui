import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { atRest } from "#/tests/moments.ts";
import { basic, library } from "#/tests/popover-pages.tsx";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import { booleanIn, keyOf, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");

const graph = await modelGraph(formalModels.popover);
const where = "the popover replay";
const kernelAlone = "back";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const is = (vars: Vars, name: string) => booleanIn(vars[name], where);

function modelledPopover(start: Vars) {
  const controlled = is(start, "controlled");
  const heard = { asked: "nothing", dismissed: false };
  let held = is(start, "opened");
  let disabled = is(start, "disabled");
  const page = basic(
    {
      ...(controlled ? { opened: held } : { defaultOpened: held }),
      disabled: true,
      closeOnEscape: is(start, "escapeCloses"),
      closeOnClickOutside: is(start, "outsideCloses"),
      transitionProps: { duration: 0 },
      onChange: (next) => {
        if (controlled) heard.asked = next ? "open" : "close";
      },
      onDismiss: () => {
        heard.dismissed = true;
      },
    },
    undefined,
    () => (
      <library.Popover.ContextMenu>
        <div data-testid="area">Area</div>
      </library.Popover.ContextMenu>
    ),
  );
  page.get("target").focus();
  page.setProps({ disabled });
  const escapeOn = (name: string) => {
    const element = page.get(name);
    element.focus();
    element.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
    );
  };
  const holds = (next: boolean) => {
    held = next;
    page.setProps({ opened: held });
  };
  const agentTakes = async (action: "open" | "close") => {
    const agent = await createAgent();
    const entry = agent.snapshot().find(({ component }) => component === "popover");
    if (entry === undefined) throw new Error("the agent's snapshot has no popover.");
    const reported = agent.act({ steps: [{ ref: entry.ref, action }] });
    await Promise.race([reported, atRest()]);
  };
  const steps: Readonly<Record<string, (before: Vars) => void | Promise<void>>> = {
    pressTarget: () => page.get("target").click(),
    pressContextMenu: () =>
      void page
        .get("area")
        .dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })),
    pressOutside: () =>
      void page.get("after").dispatchEvent(new MouseEvent("mousedown", { bubbles: true })),
    escapeInside: () => escapeOn("input"),
    escapeElsewhere: () => escapeOn("target"),
    agentOpens: () => agentTakes("open"),
    agentCloses: () => agentTakes("close"),
    appGrants: (before) => holds(stringIn(before.asked, where) === "open"),
    appChanges: () => holds(!held),
    appDisables: () => {
      disabled = !disabled;
      page.setProps({ disabled });
    },
  };
  return {
    take: async (label: string, before: Vars) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      Object.assign(heard, { asked: "nothing", dismissed: false });
      page.get("target").focus();
      await step(before);
      flush();
      await new Promise((resolve) => setTimeout(resolve));
      flush();
    },
    got: () => ({
      shown: page.isOpen(),
      expanded: page.get("target").getAttribute("aria-expanded"),
      ...heard,
      focusReturned: page.get("target") === document.activeElement,
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

function expectedOf(vars: Vars, focusReturned: unknown) {
  const shown = is(vars, "opened") && !is(vars, "disabled");
  return {
    shown,
    expanded: String(is(vars, "opened")),
    asked: stringIn(vars.asked, where),
    dismissed: is(vars, "dismissed"),
    focusReturned,
  };
}

const settings = ["controlled", "escapeCloses", "outsideCloses"] as const;

const settingsOf = (vars: Vars) =>
  settings.filter((name) => is(vars, name)).join(", ") || "none of its settings";

const statesUnder = Map.groupBy(graph.states.values(), ({ vars }) => settingsOf(vars));

function shortestPathTo(id: string): { readonly start: string; readonly path: GraphEdge[] } {
  const initial = graph.initial.find((state) => state.id === id);
  if (initial !== undefined) return { start: id, path: [] };
  const paths = graph.initial
    .filter((state) => settingsOf(state.vars) === settingsOf(varsOf(graph, id)))
    .map((state) => ({ start: state.id, path: pathBetween(graph, state.id, id) }))
    .filter(({ path }) => path.every(({ label }) => label !== kernelAlone))
    .sort((one, other) => one.path.length - other.path.length);
  const [shortest] = paths;
  if (shortest === undefined) throw new Error(`no page reaches ${id} without ${kernelAlone}.`);
  return shortest;
}

for (const [on, states] of statesUnder) {
  test(
    `every step the Popover model takes with ${on} shows, asks, dismisses and gives focus back as the model says`,
    { tags: ["rule:restated-model-popover-tied"] },
    async () => {
      for (const { id } of states) {
        const { start, path } = shortestPathTo(id);
        for (const edge of graph.out.get(id) ?? []) {
          if (edge.label === kernelAlone) continue;
          using popover = modelledPopover(varsOf(graph, start));
          for (const step of [...path, edge]) {
            await popover.take(step.label, varsOf(graph, step.from));
          }
          const steps = [...path, edge].map(({ label }) => label).join(", ");
          expect(popover.got(), `${steps} from ${keyOf(varsOf(graph, start))}`).toEqual(
            expectedOf(
              varsOf(graph, edge.to),
              edge.label === "escapeInside"
                ? is(varsOf(graph, edge.to), "focusReturned")
                : expect.any(Boolean),
            ),
          );
        }
      }
    },
  );
}

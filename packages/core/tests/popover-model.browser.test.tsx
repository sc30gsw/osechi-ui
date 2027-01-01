import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { atRest } from "#/tests/moments.ts";
import { basic, library, shown } from "#/tests/popover-pages.tsx";
import {
  modelGraph,
  pathBetween,
  takeEveryStep,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  recordIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");

const { Popover } = library;

const [graph, groupGraph] = await Promise.all([
  modelGraph("formal/popover/Popover.tla.ts"),
  modelGraph("formal/popover-group/PopoverGroup.tla.ts"),
]);
const groupMembers = ["first", "second", "third"] as const;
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
  const [otherIsOpen, setOtherIsOpen] = createSignal(false);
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
    (popover) => (
      <Popover.Group>
        {popover()}
        <Popover opened={otherIsOpen()} transitionProps={{ duration: 0 }}>
          <Popover.Target>
            <button type="button">Other</button>
          </Popover.Target>
          <Popover.Dropdown>Other</Popover.Dropdown>
        </Popover>
      </Popover.Group>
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
    groupMovesOn: () => {
      for (const isOpen of [true, false]) {
        setOtherIsOpen(isOpen);
        flush();
      }
    },
    appGrants: (before) => holds(stringIn(before.asked, where) === "open"),
    appChanges: () => holds(!held),
    appDisables: () => {
      disabled = !disabled;
      page.setProps({ disabled });
    },
  };
  return {
    take: async ({ action, label }: GraphEdge, before: Vars) => {
      const step = steps[action];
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
    .filter(({ path }) => path.every(({ action }) => action !== kernelAlone))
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
          if (edge.action === kernelAlone) continue;
          using popover = modelledPopover(varsOf(graph, start));
          for (const step of [...path, edge]) {
            await popover.take(step, varsOf(graph, step.from));
          }
          const steps = [...path, edge].map(({ label }) => label).join(", ");
          expect(popover.got(), `${steps} from ${keyOf(varsOf(graph, start))}`).toEqual(
            expectedOf(
              varsOf(graph, edge.to),
              edge.action === "escapeInside"
                ? is(varsOf(graph, edge.to), "focusReturned")
                : expect.any(Boolean),
            ),
          );
        }
      }
    },
  );
}

function modelledGroup(start: Vars) {
  const othersAreKeptBy = stringIn(start.othersAreKeptBy, where);
  const membersOnPage = groupMembers.map((name) => {
    const controlled = name !== "first" && othersAreKeptBy !== "itself";
    const [held, setHeld] = createSignal(false);
    const [disabled, setDisabled] = createSignal(false);
    return { name, controlled, held, setHeld, disabled, setDisabled };
  });
  const page = shown(() => (
    <Popover.Group>
      {membersOnPage.map(({ name, controlled, held, setHeld, disabled }) => (
        <Popover
          {...(controlled ? { opened: held() } : {})}
          disabled={disabled()}
          transitionProps={{ duration: 0 }}
          onChange={(next) => {
            if (othersAreKeptBy === "an app that grants") setHeld(next);
          }}
        >
          <Popover.Target>
            <button data-testid={name} type="button">
              {name}
            </button>
          </Popover.Target>
          <Popover.Dropdown data-testid={`${name}-dropdown`}>{name}</Popover.Dropdown>
        </Popover>
      ))}
    </Popover.Group>
  ));
  const moves = (name: string, opens: boolean) => {
    const member = membersOnPage.find((each) => each.name === name);
    if (member?.controlled === true) member.setHeld(opens);
    else page.get(name).click();
  };
  return {
    take: ({ action, label, parameters }: GraphEdge) => {
      if (action === "opens" || action === "closes") {
        moves(stringIn(parameters[0], where), action === "opens");
      } else if (action === "appDisables" || action === "appEnables") {
        const off = action === "appDisables" ? stringIn(parameters[0], where) : undefined;
        for (const { name, setDisabled } of membersOnPage) setDisabled(name === off);
      } else throw new Error(`the page takes no step ${label}.`);
      flush();
    },
    opened: () =>
      groupMembers.filter(
        (name) => page.find(`${name}-dropdown`)?.matches(":popover-open") === true,
      ),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test.each(
  groupGraph.initial.map((start) => ({
    start,
    keeper: stringIn(start.vars.othersAreKeptBy, where),
  })),
)(
  "every step the Popover group model takes with two members kept by $keeper shows the Popovers the model says",
  { tags: ["rule:restated-model-popover-tied"] },
  async ({ start }) => {
    using group = modelledGroup(start.vars);
    const taken: string[] = [];
    await takeEveryStep(groupGraph, start, async (edge) => {
      group.take(edge);
      await Promise.resolve();
      flush();
      taken.push(edge.label);
      const after = varsOf(groupGraph, edge.to);
      const opened = recordIn(after.opened, where);
      const disabled = stringIn(after.disabled, where);
      expect(group.opened(), taken.slice(-8).join(", ")).toEqual(
        groupMembers.filter((name) => is(opened, name) && name !== disabled),
      );
    });
  },
);

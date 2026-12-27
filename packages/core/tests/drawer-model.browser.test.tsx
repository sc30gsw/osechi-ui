import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { type Pull, pullOn } from "#/spec/drawer-actions.ts";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import {
  booleanIn,
  numberIn,
  keyOf,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Drawer } = library;

const graph = await modelGraph(formalModels.drawerSwipe);
const where = "the drawer replay";
const heights = { half: 0.5, full: 1 } as const;
const unit = () => innerHeight / 8;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const is = (vars: Vars, name: string) => booleanIn(vars[name], where);

const justUnderTwoUnits = 51;

const flicks = { closing: -1, opening: 1 } as const;

function modelledDrawer(start: Vars) {
  const snaps = is(start, "snaps");
  const [opened, setOpened] = createSignal(false);
  const [snap, setSnap] = createSignal<Library.DrawerSnapPoint>(heights.half);
  const [swipes, setSwipes] = createSignal(true);
  let said = "nothing";
  const page = shown(() => (
    <Drawer
      label="Drawer"
      position="bottom"
      size={innerHeight}
      {...(snaps ? { snapPoints: [heights.half, heights.full], activeSnapPoint: snap() } : {})}
      opened={opened()}
      withHandle
      dragHandlePosition="inside"
      withSwipe={swipes()}
      transitionProps={{ duration: 0 }}
      onClose={() => {
        said = "close";
        if (!is(start, "refuses")) setOpened(false);
      }}
      onSnapPointChange={(point) => {
        said = point === heights.half ? "half" : "full";
        setSnap(point);
      }}
    >
      <input aria-label="Field" data-testid="field" />
      <p data-testid="text">Text</p>
    </Drawer>
  ));
  const found = (selector: string) => {
    const element = document.querySelector<HTMLElement>(selector);
    if (element === null) throw new Error(`the page has no ${selector}.`);
    return element;
  };
  const content = () => found("[role=dialog]");
  let finger: Pull | undefined;
  let travelled = 0;
  const pull = () => {
    if (finger === undefined) throw new Error("no finger is on the page.");
    return finger;
  };
  const presses = (selector: string) => {
    finger = pullOn(found(selector));
    travelled = 0;
  };
  const moves = (travel: number) => {
    travelled = travel * unit();
    pull().to(0, travelled);
  };
  const flicked = (way: keyof typeof flicks) => {
    pull().to(0, travelled + flicks[way] * unit());
    pull().to(0, travelled, justUnderTwoUnits);
    pull().letGo(0);
  };
  const movesTo = (point: keyof typeof heights) => setSnap(heights[point]);
  const steps: Readonly<Record<string, (before: Vars) => void>> = {
    open: () => {
      setSnap(heights.half);
      setOpened(true);
    },
    appCloses: () => void setOpened(false),
    appMovesTo_half: () => void movesTo("half"),
    appMovesTo_full: () => void movesTo("full"),
    press: () => presses("[data-testid=text]"),
    pressHandle: () => presses("[aria-hidden][data-handle-position]"),
    pressOnAGestureOfItsOwn: () => {
      const own = pullOn(found("[data-testid=field]"));
      own.to(0, 4 * unit());
      own.letGo();
    },
    move_m4: () => moves(-4),
    move_0: () => moves(0),
    move_1: () => moves(1),
    move_4: () => moves(4),
    moveAcross: () => pull().to(50, 0),
    release_still: () => pull().letGo(),
    release_closing: (before) =>
      stringIn(before.finger, where) === "held" ? pull().letGo() : flicked("closing"),
    release_opening: (before) =>
      stringIn(before.finger, where) === "held" ? pull().letGo() : flicked("opening"),
    browserTakesThePointer: () => pull().cancel(),
    swipeIsTurnedOff: () => {
      setSwipes(false);
      flush();
      setSwipes(true);
    },
  };
  return {
    take: (label: string, before: Vars) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      said = "nothing";
      step(before);
      flush();
    },
    got: () => ({
      opened: opened(),
      said,
      ...(opened()
        ? {
            dragging: content().hasAttribute("data-dragging"),
            offset: Math.round(content().getBoundingClientRect().top / unit()),
          }
        : {}),
    }),
    [Symbol.dispose]: () => {
      finger?.cancel();
      page[Symbol.dispose]();
    },
  };
}

function expectedOf(vars: Vars) {
  const opened = is(vars, "opened");
  return {
    opened,
    said: stringIn(vars.said, where),
    ...(opened
      ? {
          dragging: stringIn(vars.finger, where) === "dragging",
          offset: numberIn(vars.offset, where),
        }
      : {}),
  };
}

const settings = ["snaps", "refuses"] as const;

const settingsOf = (vars: Vars) =>
  settings.filter((name) => is(vars, name)).join(", ") || "none of its settings";

const statesUnder = Map.groupBy(graph.states.values(), ({ vars }) => settingsOf(vars));

for (const [on, states] of statesUnder) {
  test(`every step the Drawer model takes with ${on} moves, asks, closes and rests as the model says`, () => {
    for (const { id } of states) {
      const start = graph.initial.find(
        (initial) => settingsOf(initial.vars) === settingsOf(varsOf(graph, id)),
      );
      if (start === undefined) throw new Error(`no page starts with ${on}.`);
      const path = pathBetween(graph, start.id, id);
      for (const edge of graph.out.get(id) ?? []) {
        using drawer = modelledDrawer(start.vars);
        for (const step of [...path, edge]) drawer.take(step.label, varsOf(graph, step.from));
        const steps = [...path, edge].map(({ label }) => label).join(", ");
        expect(drawer.got(), `${steps} from ${keyOf(start.vars)}`).toEqual(
          expectedOf(varsOf(graph, edge.to)),
        );
      }
    }
  });
}

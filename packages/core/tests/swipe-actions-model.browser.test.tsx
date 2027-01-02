import { createSignal, flush, For } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { pullOn } from "#/spec/drawer-actions.ts";
import { shown } from "#/tests/popover-pages.tsx";
import type { SwipeActionsOpened } from "../../animated/src/index.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { SwipeActions } = await builtLibraries<LibraryExports>();

await linkLibraryStylesheets();

const graph = await modelGraph("formal/swipe-actions/SwipeActions.tla.ts");
const where = "the swipe actions replay";
const everyRow = ["a", "b"] as const;
const untilFinishedByHand = "1000s";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const promisesSettled = async () => {
  for (let turn = 0; turn < 10; turn += 1) await Promise.resolve();
  flush();
};

const stillMoving = (element: HTMLElement) => element.closest("[data-leaving]") !== null;

const drawn = (list: HTMLElement) => {
  for (const animation of list.getAnimations({ subtree: true })) {
    const { effect } = animation;
    const target = effect instanceof KeyframeEffect ? effect.target : null;
    if (!(target instanceof HTMLElement && stillMoving(target))) animation.finish();
  }
};

type ModelRow = { readonly name: string };

const rowNamed = (name: string): ModelRow => ({ name });

function modelledRows(refuses: boolean) {
  const [there, setThere] = createSignal<readonly ModelRow[]>(everyRow.map(rowNamed));
  const [opened, setOpened] = createSignal<SwipeActionsOpened | null>(null);
  let asked = "nothing";
  let heard = "nothing";
  let isKept = false;
  const takesOut = (row: string) =>
    void setThere((rows) => rows.filter(({ name }) => name !== row));
  const isGone = (row: string) => {
    heard = "gone";
    if (!isKept) takesOut(row);
  };
  const page = shown(() => (
    <SwipeActions
      data-testid="list"
      rowDescription="Arrows show the actions"
      w={400}
      style={{ "--osechi-duration-normal": untilFinishedByHand }}
      opened={opened()}
      onChange={(next) => {
        asked = next?.value ?? "none";
        if (!refuses) setOpened(next);
      }}
    >
      <For each={there()}>
        {({ name: row }) => (
          <SwipeActions.Row value={row} data-testid={`row ${row}`} onFullSwipe={() => isGone(row)}>
            <SwipeActions.Content data-testid={`content ${row}`}>
              <button
                type="button"
                data-testid={`button ${row}`}
                onClick={() => {
                  heard = "press";
                }}
              >
                {row}
              </button>
            </SwipeActions.Content>
            <SwipeActions.Actions side="end" data-testid={`actions ${row}`}>
              <SwipeActions.Action data-testid={`action ${row}`}>Mute</SwipeActions.Action>
              <SwipeActions.Action data-testid={`remove ${row}`} onRowLeaveEnd={() => isGone(row)}>
                Delete
              </SwipeActions.Action>
            </SwipeActions.Actions>
          </SwipeActions.Row>
        )}
      </For>
    </SwipeActions>
  ));
  const { find, get } = page;
  const clicks = (name: string) =>
    get(name).dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }),
    );
  const pulls = (row: string, by: number) => {
    const finger = pullOn(get(`content ${row}`));
    finger.to(by, 0);
    finger.letGo();
    clicks(`button ${row}`);
  };
  const presses = (key: string) => {
    document.activeElement?.dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  };
  const isOpen = (row: string) => find(`actions ${row}`)?.inert === false;
  const steps: Readonly<Record<string, (row: string, parameter: TlaValue) => void>> = {
    press: (row) => {
      pullOn(get(`content ${row}`)).letGo();
      clicks(`button ${row}`);
    },
    pullOpen: (row) => pulls(row, isOpen(row) ? -20 : -100),
    pullShut: (row) => pulls(row, 100),
    pullAllTheWay: (row) => pulls(row, -350),
    gapCloses: (row, kept) => {
      isKept = booleanIn(kept, where);
      for (const animation of get(`row ${row}`).getAnimations()) animation.finish();
    },
    pressAction: (row) => void clicks(`action ${row}`),
    pressActionThatRemoves: (row) => void clicks(`remove ${row}`),
    arrowTowardTheActions: (row) => presses(isOpen(row) ? "ArrowRight" : "ArrowLeft"),
    escape: () => presses("Escape"),
    focusRow: (row) => get(`row ${row}`).focus(),
    leavePage: () => (document.activeElement as HTMLElement | null)?.blur(),
    appHolds: (row) => void setOpened(row === "none" ? null : { value: row, side: "end" }),
    appRemoves: takesOut,
    appBringsBack: (row) =>
      void setThere((rows) =>
        everyRow.flatMap((each) =>
          each === row ? [rowNamed(each)] : rows.filter(({ name }) => name === each),
        ),
      ),
    appRemakes: (row) => {
      isKept = true;
      setThere((rows) => rows.map((each) => (each.name === row ? rowNamed(row) : each)));
    },
  };
  const focused = () => {
    const name = (document.activeElement as HTMLElement | null)?.dataset.testid;
    return name?.replace("action ", "actions ") ?? "page";
  };
  const placeOf = (row: string) => {
    const element = find(`row ${row}`);
    if (element === null) return "gone";
    return element.hasAttribute("data-leaving") ? "leaving" : "here";
  };
  return {
    take: async ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the page takes no step ${action}.`);
      asked = "nothing";
      heard = "nothing";
      const [row, parameter] = parameters;
      step(row === undefined ? "" : stringIn(row, where), parameter);
      flush();
      await promisesSettled();
      drawn(get("list"));
    },
    got: () => ({
      held: opened()?.value ?? "none",
      open: everyRow.filter(isOpen),
      places: everyRow.map(placeOf),
      focus: focused(),
      asked,
      heard,
    }),
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

function expectedOf(vars: Vars) {
  const held = stringIn(vars.held, where);
  const places = [stringIn(vars.placeA, where), stringIn(vars.placeB, where)];
  return {
    held,
    open: everyRow.filter((row, index) => row === held && places[index] === "here"),
    places,
    focus: stringIn(vars.focus, where),
    asked: stringIn(vars.asked, where),
    heard: stringIn(vars.heard, where),
  };
}

for (const start of graph.initial) {
  const refuses = booleanIn(start.vars.refuses, where);
  const app = refuses ? "refuses each request" : "takes each request";
  test(
    `every step the SwipeActions model takes in an app that ${app} opens, leaves, asks and focuses as the model says`,
    { timeout: 120_000 },
    async () => {
      using rows = modelledRows(refuses);
      const last: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        await rows.take(edge);
        last.push(edge.label);
        expect(rows.got(), last.slice(-8).join(", ")).toEqual(expectedOf(varsOf(graph, edge.to)));
      });
    },
  );
}

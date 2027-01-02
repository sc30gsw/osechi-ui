import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { numberIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  modelGraph,
  takeEveryStepFromAStart,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries } from "../../../tests/support/built-libraries.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { shown } from "#/tests/popover-pages.tsx";

const { HoldConfirm } = await builtLibraries<LibraryExports>();

const graph = await modelGraph("formal/hold-confirm/HoldConfirm.tla.ts");
const where = "the HoldConfirm replay";
const holdDuration = 60_000;
const resetAfter = 2000;
const doublePressTime = 500;
const armedTime = 3000;
const leastPending = 300;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  expect(gate.finishDescribed()).toEqual([]);
});

function modelledButton() {
  const calls: PromiseWithResolvers<void>[] = [];
  const errors: unknown[] = [];
  const [status, setStatus] = createSignal<"idle" | undefined>(undefined);
  const page = shown(() => (
    <HoldConfirm
      data-testid="button"
      hint="Hold to delete"
      holdDuration={holdDuration}
      resetAfter={resetAfter}
      status={status()}
      onConfirm={() => {
        const call = Promise.withResolvers<void>();
        calls.push(call);
        return call.promise;
      }}
      onError={(error) => errors.push(error)}
    >
      Delete
    </HoldConfirm>
  ));
  const button = page.get("button");
  const click = () =>
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  const pointer = (type: string) =>
    button.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        button: 0,
        buttons: type === "pointerdown" ? 1 : 0,
        cancelable: true,
        isPrimary: true,
        pointerId: 1,
        pointerType: "mouse",
      }),
    );
  const callOf = ({ parameters }: GraphEdge) => calls[numberIn(parameters[0], where) - 1];
  const steps: Readonly<Record<string, (edge: GraphEdge) => unknown>> = {
    pressDown: () => pointer("pointerdown"),
    fill: () => vi.advanceTimersByTime(holdDuration),
    release: () => {
      pointer("pointerup");
      click();
    },
    cancel: () => pointer("pointercancel"),
    clickWithoutAPress: click,
    waitPastADoublePress: () => vi.advanceTimersByTime(doublePressTime),
    waitUntilTheSecondPressIsLate: () => vi.advanceTimersByTime(armedTime - doublePressTime),
    land: (edge) => callOf(edge)?.resolve(),
    refuse: (edge) => callOf(edge)?.reject(new Error("refused")),
    waitUntilDoneEnds: () => vi.advanceTimersByTime(resetAfter),
    theAppTakesTheStatusAndGivesItBack: () => {
      setStatus("idle");
      flush();
      setStatus(undefined);
    },
  };
  return {
    take: async (edge: GraphEdge) => {
      const step = steps[edge.action];
      if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
      const before = calls.length;
      step(edge);
      flush();
      if (calls.length > before) vi.advanceTimersByTime(leastPending);
      for (let turn = 0; turn < 3; turn += 1) await Promise.resolve();
      flush();
    },
    read: () => ({
      status: button.dataset.status,
      press: "held" in button.dataset ? "held" : "holding" in button.dataset ? "holding" : "none",
      asksForASecondPress: button.querySelector('[data-message="hint"][data-shown]') !== null,
      runs: calls.length,
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const expected = (vars: Vars) => ({
  status: stringIn(vars.status, where),
  press: stringIn(vars.press, where),
  asksForASecondPress: stringIn(vars.arm, where) !== "off",
  runs: Array.isArray(vars.promises)
    ? vars.promises.filter((promise) => promise !== "unasked").length
    : Number.NaN,
});

test(
  "a HoldConfirm takes every step of its model from every state: what it shows, whether it fills, whether it asks for a second press, and how often its action ran",
  { tags: ["rule:restated-model-hold-confirm-tied"], timeout: 60_000 },
  async () => {
    let before: Promise<void> = Promise.resolve();
    const taken = await takeEveryStepFromAStart(graph, ({ steps, edge }) => {
      before = before.then(async () => {
        using button = modelledButton();
        for (const step of steps) await button.take(step);
        expect(button.read(), steps.map(({ label }) => label).join(", ")).toEqual(
          expected(varsOf(graph, edge.to)),
        );
      });
      return before;
    });
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);

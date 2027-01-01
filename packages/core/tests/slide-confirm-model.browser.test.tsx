import { flush } from "solid-js";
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

const { SlideConfirm } = await builtLibraries<LibraryExports>();

const graph = await modelGraph("formal/slide-confirm/SlideConfirm.tla.ts");
const where = "the SlideConfirm replay";
const resetAfter = 2000;
const doublePressTime = 500;
const armedTime = 3000;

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
  const page = shown(() => (
    <SlideConfirm
      data-testid="button"
      label="Slide to pay"
      hint="Press again to pay"
      resetAfter={resetAfter}
      onConfirm={() => {
        const call = Promise.withResolvers<void>();
        calls.push(call);
        return call.promise;
      }}
      onError={(error) => errors.push(error)}
    />
  ));
  const button = page.get("button");
  const clickByPointer = () =>
    button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  const handle = button.querySelector<HTMLElement>(".osechi-SlideConfirm-handle");
  const rail = button.querySelector<HTMLElement>(".osechi-SlideConfirm-rail");
  if (handle === null || rail === null) throw new Error("the button has no handle.");
  const way = rail.offsetWidth;
  const pointer = (type: string, clientX = 0, pointerId = 1) =>
    handle.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        button: 0,
        buttons: type === "pointerup" ? 0 : 1,
        cancelable: true,
        clientX,
        isPrimary: pointerId === 1,
        pointerId,
        pointerType: "touch",
      }),
    );
  let at = 0;
  const moveTo = (x: number) => {
    at = x;
    pointer("pointermove", x);
  };
  const callOf = ({ parameters }: GraphEdge) => calls[numberIn(parameters[0], where) - 1];
  const steps: Readonly<Record<string, (edge: GraphEdge) => unknown>> = {
    pressTheHandle: () => {
      at = 0;
      pointer("pointerdown");
    },
    slideOnTheWay: () => moveTo(way / 2),
    slideToTheEnd: () => moveTo(way),
    slideBackToTheStart: () => moveTo(0),
    letGo: () => {
      pointer("pointerup", at);
      clickByPointer();
    },
    letGoOffTheButton: () => pointer("pointerup", at),
    loseTheSlide: () =>
      document.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Escape" })),
    theBrowserTakesTheFinger: () => pointer("pointercancel"),
    pressBesideTheHandle: () => {
      button.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 2 }));
      clickByPointer();
    },
    clickWithoutAPointer: () => button.click(),
    waitPastADoublePress: () => vi.advanceTimersByTime(doublePressTime),
    waitUntilTheSecondPressIsLate: () => vi.advanceTimersByTime(armedTime - doublePressTime),
    land: (edge) => callOf(edge)?.resolve(),
    refuse: (edge) => callOf(edge)?.reject(new Error("refused")),
    waitUntilDoneEnds: () => vi.advanceTimersByTime(resetAfter),
  };
  return {
    take: async (edge: GraphEdge) => {
      const step = steps[edge.action];
      if (step === undefined) throw new Error(`the page takes no step ${edge.label}.`);
      step(edge);
      flush();
      for (let turn = 0; turn < 3; turn += 1) await Promise.resolve();
      flush();
    },
    read: () => ({
      status: button.dataset.status,
      isSliding: "sliding" in handle.dataset,
      asksForASecondPress: button.querySelector('[data-message="hint"][data-shown]') !== null,
      runs: calls.length,
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const expected = (vars: Vars) => ({
  status: stringIn(vars.status, where),
  isSliding: stringIn(vars.slide, where) === "sliding",
  asksForASecondPress: stringIn(vars.arm, where) !== "off",
  runs: Array.isArray(vars.promises)
    ? vars.promises.filter((promise) => promise !== "unasked").length
    : Number.NaN,
});

test(
  "a SlideConfirm takes every step of its model from every state: what it shows, whether its handle slides, whether it asks for a second press, and how often its action ran",
  { tags: ["rule:restated-model-slide-confirm-tied"], timeout: 60_000 },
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

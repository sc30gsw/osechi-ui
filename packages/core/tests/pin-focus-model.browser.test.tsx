import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { numberIn } from "../../../scripts/formal/tla-value.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import type { PinInputController } from "#/src/index.ts";

const { createPinInput, PinInput } = library;
const graph = await modelGraph("formal/pin-focus/PinFocus.tla.ts");
const where = "the pin focus replay";

function modelled() {
  const [length, setLength] = createSignal(3);
  const [connected, setConnected] = createSignal(true);
  const held: { code?: PinInputController } = {};
  function Page() {
    const code = createPinInput({ length });
    held.code = code;
    return (
      <PinInput data-testid="code" length={length()} controller={connected() ? code : undefined} />
    );
  }
  const page = shown(() => <Page />);
  const { code } = held;
  if (code === undefined) throw new Error("The page made no code.");
  const inputs = () => [...page.get("code").querySelectorAll("input")];
  const steps: Readonly<Record<string, (place: number) => void>> = {
    press: (place) => inputs()[place]?.focus(),
    focus: code.focus,
    focusNext: code.focusNext,
    focusPrevious: code.focusPrevious,
    blur: () => (document.activeElement as HTMLElement).blur(),
    resize: () => setLength((now) => (now === 3 ? 2 : 3)),
    connect: () => setConnected((now) => !now),
  };
  return {
    take: ({ action, parameters, label }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      step(Number(parameters[0]));
      flush();
    },
    seen: () => ({
      told: code.focusedIndex(),
      focused: inputs().findIndex((input) => input === document.activeElement),
    }),
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

test("every step the pin focus model takes focuses the cell it says, and focusedIndex tells it", () => {
  const [start] = graph.initial;
  const steps = reachedFrom(graph, start.id).flatMap((from) => graph.out.get(from) ?? []);
  expect(steps).not.toEqual([]);
  for (const edge of steps) {
    using page = modelled();
    const path = [...pathBetween(graph, start.id, edge.from), edge];
    for (const step of path) page.take(step);
    const { now, inPage } = varsOf(graph, edge.to);
    const trail = path.map(({ label }) => label).join(", ");
    expect(page.seen(), trail).toEqual({
      told: numberIn(now, where),
      focused: numberIn(inPage, where),
    });
  }
});

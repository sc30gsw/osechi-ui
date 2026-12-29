import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { mounted } from "#/tests/direction-pages.tsx";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { ScrollAreaAutosize } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/scroll-area/ScrollArea.tla.ts");
const where = "the scroll area replay";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

type Told = { reachedStart: number; reachedEnd: number; said: boolean[] };

type Move = Pick<GraphEdge, "action" | "label" | "parameters"> & {
  readonly to: string;
  readonly told: Told;
  readonly changesContent: boolean;
};

const nothingTold = (): Told => ({ reachedStart: 0, reachedEnd: 0, said: [] });

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", failed);
  document.head.append(stylesheet);
});

const isMeasured = (id: string) => !booleanIn(varsOf(graph, id).waiting, where);

function toldBy(path: readonly string[]): Told {
  const steps = path.map((id) => varsOf(graph, id));
  return {
    reachedStart: steps.filter(({ reachedStart }) => reachedStart === true).length,
    reachedEnd: steps.filter(({ reachedEnd }) => reachedEnd === true).length,
    said: steps.filter(({ said }) => said === true).map(({ told }) => told === true),
  };
}

function movesFrom(id: string): Move[] {
  const taken = (graph.out.get(id) ?? []).filter(({ action }) => action !== "turn");
  return taken.map(({ action, label, parameters, to }) => {
    const named = { action, label, parameters };
    if (isMeasured(to)) return { ...named, to, told: toldBy([to]), changesContent: false };
    const measured = graph.out.get(to)?.find((edge) => edge.action === "measure")?.to;
    if (measured === undefined) throw new Error(`${where}: a change is never measured.`);
    return { ...named, to: measured, told: toldBy([to, measured]), changesContent: true };
  });
}

function pathsOfMeasuredStates(start: string): ReadonlyMap<string, readonly Move[]> {
  const paths = new Map<string, readonly Move[]>([[start, []]]);
  for (const [id, path] of paths) {
    for (const move of movesFrom(id)) {
      if (!paths.has(move.to)) paths.set(move.to, [...path, move]);
    }
  }
  return paths;
}

function walksFrom(id: string): (readonly Move[])[] {
  return movesFrom(id).flatMap((move) => [
    [move],
    ...(move.changesContent ? movesFrom(move.to).map((next) => [move, next]) : []),
  ]);
}

const twoFrames = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve)));
  });

function modelledArea() {
  const [height, setHeight] = createSignal(50);
  let told = nothingTold();
  let across = 0;
  const page = mounted(() => (
    <ScrollAreaAutosize
      mah={100}
      w={200}
      onTopReached={() => (told.reachedStart += 1)}
      onBottomReached={() => (told.reachedEnd += 1)}
      onOverflowChange={(overflows) => told.said.push(overflows)}
    >
      <div style={{ height: `${height()}px`, width: "500px" }} />
    </ScrollAreaAutosize>
  ));
  const viewport = page.host.querySelector<HTMLElement>("[data-scrollarea-viewport]");
  if (viewport === null) throw new Error(`${where}: the area has no viewport.`);
  const furthest = () => viewport.scrollHeight - viewport.clientHeight;
  const tops: Readonly<Record<string, () => number>> = {
    start: () => 0,
    middle: () => furthest() / 2,
    end: furthest,
  };
  const steps: Readonly<Record<string, (value: string) => void>> = {
    scroll: (to) => viewport.scrollTo({ top: tops[to]() }),
    scrollAcross: () => {
      across = across === 20 ? 40 : 20;
      viewport.scrollTo({ left: across });
    },
    grow: () => setHeight((from) => (from === 50 ? 300 : from + 200)),
    shrink: () => setHeight(50),
  };
  return {
    take: async ({ action, label, parameters }: Move) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`${where}: the page takes no step ${label}.`);
      told = nothingTold();
      step(parameters.map((value) => stringIn(value, where)).join());
      flush();
      await twoFrames();
      flush();
      await twoFrames();
      return told;
    },
    got: () => {
      const { scrollTop } = viewport;
      const overflows = furthest() > 0;
      const place = scrollTop === 0 ? "start" : scrollTop >= furthest() - 1 ? "end" : "middle";
      return { place, overflows };
    },
    settled: twoFrames,
    [Symbol.dispose]() {
      page[Symbol.dispose]();
    },
  };
}

function expectedOf(vars: Vars) {
  return {
    place: stringIn(vars.place, where),
    overflows: booleanIn(vars.overflows, where),
  };
}

const [start] = graph.initial;
if (start === undefined) throw new Error(`${where}: the model has no start.`);

test(
  "every step but a turn that the scroll area model takes from the 11 states that measured steps reach, and the measurement after it, then every step after a change of the content, gives an Autosize area the place, the edges reported and the overflow told that the model says",
  { tags: ["rule:restated-model-scroll-area-tied"], timeout: 120_000 },
  async () => {
    const paths = pathsOfMeasuredStates(start.id);
    expect(paths.size).toBe(11);
    for (const [from, path] of paths) {
      for (const walk of walksFrom(from)) {
        using area = modelledArea();
        await area.settled();
        const labels = [...path, ...walk].map(({ label }) => label).join(", ");
        let last = from;
        for (const step of [...path, ...walk]) {
          expect(await area.take(step), `${step.label} of ${labels}`).toEqual(step.told);
          last = step.to;
        }
        expect(area.got(), labels).toEqual(expectedOf(varsOf(graph, last)));
      }
    }
  },
);

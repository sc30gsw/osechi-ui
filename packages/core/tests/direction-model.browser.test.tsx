import { createStore, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { mounted, reader } from "#/tests/direction-pages.tsx";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { DirectionProvider } = (await import("#/dist/index.js")) as typeof Library;

const html = document.documentElement;
const graph = await modelGraph(formalModels.direction);
const where = "the direction replay";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  html.removeAttribute("dir");
  expect(gate.finishDescribed()).toEqual([]);
});

function writePage(value: string): void {
  if (value === "none") html.removeAttribute("dir");
  else html.setAttribute("dir", value);
}

function directionOf(vars: Vars): Library.Direction {
  return stringIn(vars.held, where) === "rtl" ? "rtl" : "ltr";
}

function modelledProvider(start: Vars) {
  writePage(stringIn(start.page, where));
  const { Reader, controls } = reader();
  const [props, setProps] = createStore({
    initialDirection: directionOf(start),
    detectDirection: booleanIn(start.detects, where),
  });
  const page: { shown?: ReturnType<typeof mounted> } = {};
  const detect = (on: boolean) =>
    setProps((draft) => {
      draft.detectDirection = on;
    });
  const look = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    flush();
  };
  const steps: Readonly<Record<string, () => void>> = {
    mount: () => {
      page.shown = mounted(() => (
        <DirectionProvider {...props}>
          <Reader />
        </DirectionProvider>
      ));
    },
    write_none: () => writePage("none"),
    write_ltr: () => writePage("ltr"),
    write_rtl: () => writePage("rtl"),
    write_auto: () => writePage("auto"),
    set_ltr: () => controls().setDirection("ltr"),
    set_rtl: () => controls().setDirection("rtl"),
    toggle: () => controls().toggleDirection(),
    detectOn: () => detect(true),
    detectOff: () => detect(false),
  };
  return {
    take: ({ label }: GraphEdge) => {
      if (label === "look") return look();
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      step();
      flush();
      return undefined;
    },
    look,
    got: () => ({
      page: html.getAttribute("dir") ?? "none",
      held: page.shown === undefined ? undefined : page.shown.host.textContent,
    }),
    [Symbol.dispose]() {
      page.shown?.[Symbol.dispose]();
    },
  };
}

function expectedOf(vars: Vars) {
  return {
    page: stringIn(vars.page, where),
    held: booleanIn(vars.mounted, where) ? stringIn(vars.held, where) : undefined,
  };
}

for (const start of graph.initial) {
  const { page, held, detects } = start.vars;
  test(
    `every step the direction model takes from dir ${stringIn(page, where)} on <html>, initialDirection ${stringIn(held, where)} and detectDirection ${booleanIn(detects, where)} gives the direction and the dir the model says`,
    { tags: ["rule:restated-model-direction-tied"] },
    async () => {
      for (const from of reachedFrom(graph, start.id)) {
        const path = pathBetween(graph, start.id, from);
        for (const edge of graph.out.get(from) ?? []) {
          using provider = modelledProvider(start.vars);
          for (const step of [...path, edge]) {
            const heard = provider.take(step);
            if (heard !== undefined) await heard;
          }
          const after = varsOf(graph, edge.to);
          const steps = [...path, edge].map(({ label }) => label).join(", ");
          expect(provider.got(), steps).toEqual(expectedOf(after));
          if (booleanIn(after.waiting, where)) continue;
          await provider.look();
          expect(provider.got(), `${steps}, with nothing left to hear`).toEqual(expectedOf(after));
        }
      }
    },
  );
}

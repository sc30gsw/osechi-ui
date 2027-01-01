import { createSignal, flush, For, Show } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type { TourProps } from "#/src/index.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Tour } = library;

const graph = await modelGraph("formal/tour/Tour.tla.ts");
const where = "the tour replay";
const nothing = "none";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

const nextTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

function modelledTour(start: Vars) {
  const log = logged();
  const holder = stringIn(start.holder, where);
  const keepsActive = booleanIn(start.keepsActive, where);
  const [active, setActive] = createSignal(false);
  const [step, setStep] = createSignal(0);
  const [found, setFound] = createSignal(false);
  const [titles, setTitles] = createSignal(["1", "2", "3"]);
  const page = shown(() => (
    <>
      <button id="target-1" type="button">
        Target 1
      </button>
      <Show when={found()}>
        <button id="target-2" type="button">
          Target 2
        </button>
      </Show>
      <button id="target-3" type="button">
        Target 3
      </button>
      <Tour
        active={active()}
        mode={stringIn(start.mode, where) as NonNullable<TourProps["mode"]>}
        onClose={() => {
          log.said.push("ended");
          if (!keepsActive) setActive(false);
        }}
        onStepChange={(next) => {
          log.said.push(`change${next}`);
          if (holder === "app") setStep(next);
        }}
        onStepClose={(closed) => log.said.push(`close${closed}`)}
        onStepOpen={(opened) => log.said.push(`open${opened}`)}
        step={holder === "tour" ? undefined : step()}
        stepTransitionDuration={0}
        transitionProps={{ duration: 0 }}
        withinPortal={false}
      >
        <For each={titles()}>
          {(title) => <Tour.Step target={`#target-${title}`} title={title} />}
        </For>
      </Tour>
    </>
  ));
  const all = (part: string) => [
    ...page.host.querySelectorAll<HTMLElement>(`.osechi-Tour-${part}`),
  ];
  const beacons = () =>
    all("beacon").map((beacon) => Number(beacon.ariaLabel?.replace("Start tour: ", "")) - 1);
  const pressBeacon = (index: number) => () => all("beacon")[beacons().indexOf(index)].click();
  const press = (key: string) => () =>
    void document.body.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  const steps: Readonly<Record<string, () => void>> = {
    start: () => void setActive(true),
    stop: () => void setActive(false),
    next: () => all("navigationButton").at(-1)?.click(),
    back: () => all("navigationButton")[1].click(),
    dismiss: press("Escape"),
    arrowNext: press("ArrowRight"),
    arrowBack: press("ArrowLeft"),
    pressFirstBeacon: pressBeacon(0),
    pressSecondBeacon: pressBeacon(1),
    appWritesTheLastStep: () => void setStep(2),
    targetComes: () => void setFound(true),
    targetLeaves: () => void setFound(false),
    lastStepLeaves: () => void setTitles(["1", "2"]),
    lastStepComes: () => void setTitles(["1", "2", "3"]),
  };
  return {
    take: async (label: string) => {
      const next = steps[label];
      if (next === undefined) throw new Error(`the page takes no step ${label}.`);
      log.said.length = 0;
      next();
      flush();
      await nextTask();
      flush();
    },
    got: () => ({
      open: all("title")[0]?.textContent ?? nothing,
      counter: all("stepCounter")[0]?.textContent ?? nothing,
      inTheMiddle: all("tooltip")[0]?.dataset.centered === "",
      beacons: beacons(),
      told: log.said.join(" "),
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

function expectedOf(vars: Vars) {
  const isActive = booleanIn(vars.active, where);
  const found = booleanIn(vars.found, where);
  const count = Number(vars.count);
  const isGuided = vars.mode === "guided";
  const wanted = isGuided ? vars.step : vars.beacon;
  const open =
    isActive && wanted !== nothing && Number(wanted) < count ? Number(wanted) : undefined;
  const showsBeacons = isActive && !isGuided && vars.beacon === nothing;
  return {
    open: open === undefined ? nothing : `${open + 1}`,
    counter: open === undefined ? nothing : `${open + 1} of ${count}`,
    inTheMiddle: open === 1 && !found,
    beacons: showsBeacons
      ? [0, 1, 2].filter((index) => index < count && (index !== 1 || found))
      : [],
    told: stringIn(vars.told, where).trim(),
  };
}

for (const start of graph.initial) {
  const { mode, holder, keepsActive } = start.vars;
  test(
    `a ${stringIn(mode, where)} tour takes every step of its model, its step held by ${stringIn(holder, where)}, keepsActive ${booleanIn(keepsActive, where)}`,
    { tags: ["rule:restated-model-tour-tied"], timeout: 120_000 },
    async () => {
      using tour = modelledTour(start.vars);
      const recent: string[] = [];
      await takeEveryStep(graph, start, async ({ label, to }) => {
        recent.push(label);
        await tour.take(label);
        expect(tour.got(), recent.slice(-8).join(", ")).toEqual(expectedOf(varsOf(graph, to)));
      });
      expect(recent.length).toBeGreaterThan(100);
    },
  );
}

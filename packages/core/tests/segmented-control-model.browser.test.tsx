import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { SegmentedControl } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/segmented-control/SegmentedControl.tla.ts");
const where = "the segmented control replay";
const segments = ["a", "b"];

const afterTheEvent = () => new Promise((resolve) => setTimeout(resolve));

function modelledControl(start: Vars) {
  const owner = stringIn(start.owner, where);
  const asked: string[] = [];
  const [value, setValue] = createSignal(stringIn(start.value, where));
  const [off, setOff] = createSignal(stringIn(start.off, where));
  const [readOnly, setReadOnly] = createSignal(booleanIn(start.readOnly, where));
  const form = document.body.appendChild(document.createElement("form"));
  const dispose = render(
    () => (
      <SegmentedControl
        aria-label="Modelled"
        data={segments.map((each) => ({ value: each, label: each, disabled: off() === each }))}
        value={owner === "control" ? undefined : value()}
        readOnly={readOnly()}
        onChange={(next) => {
          asked.push(next);
          if (owner === "takingApp") setValue(next);
        }}
      />
    ),
    form,
  );
  flush();
  const steps: Readonly<Record<string, (to: string) => void>> = {
    press: (to) => form.querySelector<HTMLInputElement>(`input[value="${to}"]`)?.click(),
    reset: () => form.reset(),
    appWrites: (next) => setValue(next),
    switchReadOnly: () => setReadOnly((held) => !held),
    switchOff: (next) => setOff(next),
  };
  return {
    take: async ({ action, parameters: [to] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the segmented control takes no step ${action}.`);
      asked.length = 0;
      step(to === undefined ? "" : stringIn(to, where));
      flush();
      await afterTheEvent();
      if (action === "reset") await afterTheEvent();
      flush();
      return {
        asked: [...asked],
        ticked: form.querySelector<HTMLInputElement>("input:checked")?.value ?? "elsewhere",
        marked: form.querySelector("[data-active] > input")?.getAttribute("value") ?? "elsewhere",
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      form.remove();
    },
  };
}

for (const start of graph.initial) {
  const { owner, off, readOnly } = start.vars;
  test(
    `every step the segmented control model takes with the value held by ${stringIn(owner, where)}, ${stringIn(off, where)} disabled and readOnly ${booleanIn(readOnly, where) ? "on" : "off"} at the start asks for and shows what the model says`,
    { tags: ["rule:restated-model-segmented-control-tied"] },
    async () => {
      using control = modelledControl(start.vars);
      const taken: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        const after = varsOf(graph, edge.to);
        taken.push(edge.label);
        expect(await control.take(edge), taken.slice(-10).join(", ")).toEqual({
          asked: after.asked === "none" ? [] : [after.asked],
          ticked: after.value,
          marked: after.value,
        });
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}

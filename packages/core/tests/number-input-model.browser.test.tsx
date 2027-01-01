import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { takeEveryStepAfterReset } from "../../carousel/tests/support/steps-after-reset.ts";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { NumberInput } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/number-input/NumberInput.tla.ts");
const where = "the number input replay";

const isClamp = (value: string): value is "blur" | "strict" | "none" =>
  ["blur", "strict", "none"].includes(value);

function modelledField(start: Vars) {
  const owner = stringIn(start.owner, where);
  const clamp = stringIn(start.clamp, where);
  if (!isClamp(clamp)) throw new Error(`the field has no clampBehavior ${clamp}.`);
  const calls: string[] = [];
  const [value, setValue] = createSignal<number | string>(0);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <NumberInput
        clampBehavior={clamp}
        defaultValue={0}
        max={4}
        min={-2}
        step={3}
        value={owner === "field" ? undefined : value()}
        onChange={(next) => {
          calls.push(`change ${next}`);
          if (owner === "takingApp") setValue(next);
        }}
        onMaxReached={() => calls.push("max")}
        onMinReached={() => calls.push("min")}
        onValueChange={(next, { source }) => calls.push(`${source} ${next.value}`)}
      />
    ),
    host,
  );
  flush();
  const input = host.querySelector("input");
  if (input === null) throw new Error("the field is not rendered.");
  const write = (text: string, inputType: string) => {
    input.value = text;
    input.setSelectionRange(text.length, text.length);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
  };
  const steps: Readonly<Record<string, (given: TlaValue) => void>> = {
    type: (character) => write(input.value + stringIn(character, where), "insertText"),
    erase: () => write(input.value.slice(0, -1), "deleteContentBackward"),
    stepBy: (direction) =>
      input.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: direction === "increment" ? "ArrowUp" : "ArrowDown",
          bubbles: true,
          cancelable: true,
        }),
      ),
    leave: () => input.dispatchEvent(new FocusEvent("blur")),
    appWrites: (written) => {
      const text = stringIn(written, where);
      setValue(text === "" ? "" : Number(text));
    },
  };
  return {
    take: async ({ action, parameters: [given = ""] }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`the field takes no step ${action}.`);
      calls.length = 0;
      step(given);
      flush();
      await Promise.resolve();
      return { calls: calls.toSorted(), shown: input.value };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

function callsOf({ told, asked, reached }: Vars): string[] {
  const [source, digits, end] = [told, asked, reached].map((value = "") => stringIn(value, where));
  return [
    source === "none" ? [] : [`${source} ${digits}`],
    source === "none" || source === "prop" ? [] : [`change ${digits}`],
    end === "none" ? [] : [`${end}`],
  ]
    .flat()
    .toSorted();
}

const stepsOfTheField = ["appWrites", "erase", "leave", "stepBy", "type"];

test("the number input model takes each step a user and an app take", () => {
  const actions = [...graph.out.values()].flat().map(({ action }) => action);

  expect([...new Set(actions)].toSorted()).toEqual(stepsOfTheField);
});

for (const start of graph.initial) {
  const { owner, clamp } = start.vars;
  test(
    `every step the number input model takes with the number held by ${stringIn(owner, where)} and clampBehavior ${stringIn(clamp, where)} calls and shows what the model says`,
    { tags: ["rule:restated-model-number-input-tied"] },
    async () => {
      using field = modelledField(start.vars);
      const taken: string[] = [];
      await takeEveryStepAfterReset(graph, start, {
        resets: owner === "refusingApp" ? [] : ["told", "asked", "reached"],
        take: async (edge) => {
          const after = varsOf(graph, edge.to);
          taken.push(edge.label);
          expect(await field.take(edge), taken.slice(-10).join(", ")).toEqual({
            calls: callsOf(after),
            shown: after.digits,
          });
        },
      });
      expect(taken.length).toBeGreaterThan(0);
    },
  );
}

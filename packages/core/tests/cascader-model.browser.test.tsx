import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import type { CascaderOption } from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { Cascader } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/cascader/Cascader.tla.ts");
const where = "the cascader replay";

const data: readonly CascaderOption[] = [
  {
    value: "a",
    children: [
      { value: "x", children: [{ value: "p" }, { value: "q" }] },
      { value: "y", disabled: true },
      { value: "z" },
    ],
  },
  { value: "b" },
  { value: "c", disabled: true, children: [{ value: "w" }] },
];

const valuesIn = (path: TlaValue) => {
  const written = stringIn(path, where);
  return written === "none" ? [] : written.split("/");
};

const columnsAlong = (
  values: readonly string[],
  options: readonly CascaderOption[] = data,
): string[][] => {
  const [value, ...rest] = values;
  const next = options.find((option) => option.value === value)?.children;
  const own = options.map((option) => option.value);
  return rest.length === 0 || next === undefined ? [own] : [own, ...columnsAlong(rest, next)];
};

function mountedIn(start: Vars) {
  const held = valuesIn(start.held);
  const [value, setValue] = createSignal<string[] | null>(held.length === 0 ? null : held);
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Cascader
        closeOnSelect={false}
        changeOnSelect={booleanIn(start.changeOnSelect, where)}
        allowDeselect={booleanIn(start.deselects, where)}
        comboboxProps={{ transitionProps: { duration: 0 } }}
        data={data}
        value={value()}
        onChange={(next) => {
          if (booleanIn(start.takes, where)) setValue(next);
        }}
      />
    ),
    host,
  );
  flush();
  const field = host.querySelector('[role="combobox"]') as HTMLInputElement;
  const optionOf = (path: TlaValue) =>
    [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
      ({ textContent }) => textContent === valuesIn(path).at(-1),
    );
  let isByKeys = false;
  const type = (key: string) => () => {
    field.dispatchEvent(
      new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true }),
    );
    isByKeys = true;
  };
  const steps: Readonly<Record<string, (choice: TlaValue) => void>> = {
    next: type("ArrowDown"),
    previous: type("ArrowUp"),
    first: type("Home"),
    last: type("End"),
    into: type("ArrowRight"),
    back: type("ArrowLeft"),
    enter: type("Enter"),
    press: (choice) => {
      const option = optionOf(choice);
      if (option === undefined) return;
      option.click();
      if (option.getAttribute("aria-disabled") !== "true") isByKeys = false;
    },
    open: () => {
      type("Escape")();
      flush();
      field.click();
      isByKeys = false;
    },
  };
  field.focus();
  field.click();
  flush();
  return {
    isByKeys: () => isByKeys,
    take: async ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`${where} knows no step ${action}.`);
      step(parameters[0]);
      flush();
      await Promise.resolve();
      const current = field.getAttribute("aria-activedescendant");
      return {
        opened: field.getAttribute("aria-expanded"),
        columns: [...document.querySelectorAll('[role="listbox"]')].map((list) =>
          [...list.querySelectorAll('[role="option"]')].map(({ textContent }) => textContent),
        ),
        trail: [...document.querySelectorAll("[data-in-path]")].map(
          ({ textContent }) => textContent,
        ),
        current: current === null ? null : document.getElementById(current)?.textContent,
        sends: host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const settingsOf = ({ changeOnSelect, deselects, takes }: Vars) =>
  `changeOnSelect ${booleanIn(changeOnSelect, where)}, allowDeselect ${booleanIn(deselects, where)} and an app that ${booleanIn(takes, where) ? "takes" : "refuses"} each choice`;

for (const start of graph.initial) {
  test(
    `a Cascader takes every step of its model with ${settingsOf(start.vars)}: its columns, its current option and the path it sends`,
    { tags: ["rule:restated-model-cascader-tied"], timeout: 60_000 },
    async () => {
      using cascader = mountedIn(start.vars);
      const trail: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        trail.push(edge.label);
        const { path, held } = varsOf(graph, edge.to);
        const values = valuesIn(path);
        const taken = await cascader.take(edge);
        expect(taken, trail.slice(-12).join(", ")).toEqual({
          opened: "true",
          columns: columnsAlong(values),
          trail: values.slice(0, -1),
          current: cascader.isByKeys() ? (values.at(-1) ?? null) : null,
          sends: valuesIn(held).join(","),
        });
      });
    },
  );
}

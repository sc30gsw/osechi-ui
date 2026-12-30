import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { Select } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/select/Select.tla.ts");
const where = "the select replay";

const heldIn = (held: TlaValue) => (held === "none" ? null : stringIn(held, where));

function edited(field: HTMLInputElement, text: string, inputType: string) {
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType }));
}

function mountedIn(start: Vars) {
  const [value, setValue] = createSignal(heldIn(start.held));
  const [data, setData] = createSignal<string[]>([]);
  let told = "";
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Select
        clearable
        openOnFocus={false}
        searchable={booleanIn(start.searchable, where)}
        allowDeselect={booleanIn(start.deselects, where)}
        readOnly={booleanIn(start.readOnly, where)}
        comboboxProps={{ transitionProps: { duration: 0 } }}
        data={data()}
        value={value()}
        onChange={(next) => {
          if (booleanIn(start.takes, where)) setValue(next);
        }}
        onSearchChange={(text) => {
          told = text;
        }}
      />
    ),
    host,
  );
  flush();
  const field = host.querySelector('[role="combobox"]') as HTMLInputElement;
  const press = (root: ParentNode, selector: string, text = "") => {
    const pressed = [...root.querySelectorAll<HTMLElement>(selector)].find(
      ({ textContent }) => textContent === text,
    );
    if (pressed === undefined) throw new Error(`${where}: the page has no ${selector} "${text}".`);
    pressed.click();
  };
  const steps: Readonly<Record<string, (choice: TlaValue) => void>> = {
    type: () => edited(field, "a", "insertText"),
    fill: (choice) => edited(field, stringIn(choice, where), "insertReplacementText"),
    choose: (choice) => press(document, '[role="option"]', stringIn(choice, where)),
    press: () => field.click(),
    escape: () => {
      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    },
    leave: () => field.blur(),
    clear: () => press(host, ".osechi-InputClearButton-root"),
    write: (next) => setValue(heldIn(next)),
    load: () => setData(["Apple", "Banana"]),
  };
  return {
    take: async ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`${where} knows no step ${action}.`);
      field.focus();
      step(parameters[0]);
      flush();
      await Promise.resolve();
      return {
        opened: field.getAttribute("aria-expanded") === "true",
        shows: field.value,
        sends: host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
        told,
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const settingsOf = ({ searchable, deselects, readOnly, takes }: Vars) =>
  `searchable ${booleanIn(searchable, where)}, allowDeselect ${booleanIn(deselects, where)}, readOnly ${booleanIn(readOnly, where)} and an app that ${booleanIn(takes, where) ? "takes" : "refuses"} each choice`;

for (const start of graph.initial) {
  test(
    `a Select takes every step of its model with ${settingsOf(start.vars)}: what it shows, sends and tells, and whether it is open`,
    { tags: ["rule:restated-model-select-tied"], timeout: 60_000 },
    async () => {
      using select = mountedIn(start.vars);
      const trail: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        trail.push(edge.label);
        const { opened, held, told } = varsOf(graph, edge.to);
        expect(await select.take(edge), trail.slice(-12).join(", ")).toEqual({
          opened,
          shows: told,
          sends: heldIn(held) ?? "",
          told,
        });
      });
    },
  );
}

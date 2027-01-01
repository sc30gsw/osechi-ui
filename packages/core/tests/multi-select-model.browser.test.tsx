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

const { MultiSelect } = (await import("#/dist/index.js")) as typeof Library;

const graph = await modelGraph("formal/multi-select/MultiSelect.tla.ts");
const where = "the multi-select replay";

const labels: Readonly<Record<string, string>> = { p: "Apple", b: "Banana", c: "Acai" };

const heldIn = (held: TlaValue) => {
  const written = stringIn(held, where);
  return written === "none" ? [] : written.split("").map((letter) => labels[letter] ?? letter);
};

const wait = () => new Promise<void>((done) => queueMicrotask(done));

function dragOnto(pill: HTMLElement, over: HTMLElement, side: string) {
  const { left, right, top } = over.getBoundingClientRect();
  const dataTransfer = new DataTransfer();
  const send = (target: HTMLElement, type: string, clientX = 0) =>
    target.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer, clientX, clientY: top }),
    );
  const at = side === "before" ? left + 1 : right - 1;
  send(pill, "dragstart");
  send(over, "dragover", at);
  send(over, "drop", at);
  send(pill, "dragend");
}

function mountedIn(start: Vars) {
  const [value, setValue] = createSignal<readonly string[]>(heldIn(start.held));
  const readOnly = booleanIn(start.readOnly, where);
  let told = "";
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <MultiSelect
        clearable
        searchable
        withPillsReorder
        openOnFocus={false}
        clearSearchOnChange={booleanIn(start.clears, where)}
        {...(booleanIn(start.limited, where) ? { maxValues: 2 } : {})}
        readOnly={readOnly}
        comboboxProps={{ transitionProps: { duration: 0 } }}
        data={["Apple", "Banana", { value: "Acai", label: "Acai", disabled: true }]}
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
  const found = (selector: string, text?: string) => {
    const element = [...document.querySelectorAll<HTMLElement>(selector)].find(
      ({ textContent }) => text === undefined || textContent === text,
    );
    if (element === undefined) throw new Error(`${where}: the page has no ${selector} ${text}.`);
    return element;
  };
  const pill = (label: TlaValue) => found(".osechi-MultiSelect-pill", stringIn(label, where));
  const send = (target: HTMLElement, key: string, altKey = false) =>
    target.dispatchEvent(new KeyboardEvent("keydown", { key, altKey, bubbles: true }));
  const steps: Readonly<Record<string, (...given: readonly TlaValue[]) => void>> = {
    type: () => {
      if (readOnly) return;
      field.value = "a";
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
    },
    choose: (choice) => found('[role="option"]', stringIn(choice ?? "", where)).click(),
    erase: () => send(field, "Backspace"),
    removeByItsPill: (choice) =>
      host
        .querySelector<HTMLElement>(`[aria-label="Remove ${stringIn(choice ?? "", where)}"]`)
        ?.click(),
    moveBack: (choice) => {
      const moved = pill(choice ?? "");
      moved.focus();
      send(moved, "ArrowLeft", true);
    },
    drop: (choice, onto, side) =>
      dragOnto(pill(choice ?? ""), pill(onto ?? ""), stringIn(side ?? "", where)),
    press: () => field.click(),
    escape: () => send(field, "Escape"),
    leave: () => field.blur(),
    clear: () => found(".osechi-InputClearButton-root").click(),
    write: (next) => setValue(heldIn(next ?? "")),
  };
  return {
    take: async ({ action, parameters }: GraphEdge) => {
      const step = steps[action];
      if (step === undefined) throw new Error(`${where} knows no step ${action}.`);
      field.focus();
      step(...parameters);
      flush();
      await wait();
      return {
        opened: field.getAttribute("aria-expanded") === "true",
        pills: [...host.querySelectorAll(".osechi-MultiSelect-pill")].map(
          ({ textContent }) => textContent,
        ),
        sends: host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
        shows: field.value,
        told,
      };
    },
    [Symbol.dispose]: () => {
      dispose();
      host.remove();
    },
  };
}

const settingsOf = ({ limited, clears, readOnly, takes }: Vars) =>
  `${booleanIn(limited, where) ? "maxValues 2" : "no maxValues"}, clearSearchOnChange ${booleanIn(clears, where)}, readOnly ${booleanIn(readOnly, where)} and an app that ${booleanIn(takes, where) ? "takes" : "refuses"} each choice`;

for (const start of graph.initial) {
  test(
    `a MultiSelect takes every step of its model with ${settingsOf(start.vars)}: its pills, what it sends, shows and tells, and whether it is open`,
    { tags: ["rule:restated-model-multi-select-tied"], timeout: 60_000 },
    async () => {
      using multiSelect = mountedIn(start.vars);
      const trail: string[] = [];
      await takeEveryStep(graph, start, async (edge) => {
        trail.push(edge.label);
        const { opened, held, typed } = varsOf(graph, edge.to);
        const text = typed === "none" ? "" : stringIn(typed, where);
        expect(await multiSelect.take(edge), trail.slice(-12).join(", ")).toEqual({
          opened,
          pills: heldIn(held),
          sends: heldIn(held).join(","),
          shows: text,
          told: text,
        });
      });
    },
  );
}

import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  takeEveryStepFromAStart,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";

const { Listbox } = (await import("#/dist/index.js")) as typeof Library;

const model = "formal/listbox/Listbox.tla.ts";

const settled = () => new Promise((resolve) => setTimeout(resolve));

const listOf = (name: string) => (name === "empty" ? [] : name.split("_"));

const heldIn = (list: readonly string[]) => (list[0] === "none" ? undefined : list);

const valueIn = ({ app, own }: Vars) => heldIn(app as string[]) ?? (own as string[]);

const textOf = (shown: string) => (shown === "both" ? "" : shown);

function mounted(vars: Vars) {
  const [value, setValue] = createSignal(heldIn(vars.app as string[]));
  const [rule, setRule] = createSignal(stringIn(vars.rule, model));
  const [text, setText] = createSignal(textOf(stringIn(vars.shown, model)));
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Listbox
        aria-label="Letters"
        data={["a", "c"]}
        multiple
        value={value()}
        defaultValue={vars.own as string[]}
        onChange={(next) => setValue(next)}
        disabled={rule() === "disabled"}
        readOnly={rule() === "readOnly"}
        maxValues={rule() === "limit" ? 1 : undefined}
        searchable
        searchValue={text()}
        name="letters"
      />
    ),
    host,
  );
  flush();
  const options = () => [...host.querySelectorAll<HTMLElement>('[role="option"]')];
  const press = (item: string) =>
    options()
      .find(({ textContent }) => textContent === item)
      ?.click();
  const pressAll = () =>
    options()[0]?.dispatchEvent(
      new KeyboardEvent("keydown", { key: "a", ctrlKey: true, bubbles: true, cancelable: true }),
    );
  const steps: Record<string, (names: string[]) => unknown> = {
    write: ([name]) => setValue(heldIn(listOf(name))),
    follow: ([next]) => setRule(next),
    search: ([next]) => setText(textOf(next)),
    press: ([item]) => press(item),
    take: ([item]) => press(item),
    pressAll,
    takeAll: pressAll,
  };
  return {
    take: async (edges: readonly GraphEdge[]) => {
      await settled();
      for (const { action, parameters } of edges) {
        steps[action](parameters.map(String));
        flush();
      }
      if (["readOnly", "disabled"].includes(rule())) {
        for (const option of options()) option.click();
        pressAll();
        flush();
      }
      await settled();
      const shown = {
        options: options().map((option) => ({
          item: option.textContent,
          chosen: option.getAttribute("aria-selected") === "true",
          disabled: option.getAttribute("aria-disabled") === "true",
        })),
        sent: host.querySelector<HTMLInputElement>('input[type="hidden"]')?.value,
      };
      dispose();
      host.remove();
      return shown;
    },
  };
}

function shownIn(vars: Vars) {
  const value = valueIn(vars);
  return {
    options: ["a", "c"]
      .filter((item) => vars.shown === "both" || vars.shown === item)
      .map((item) => ({
        item,
        chosen: value.includes(item),
        disabled:
          vars.rule === "disabled" ||
          (vars.rule === "limit" && value.length > 0 && !value.includes(item)),
      })),
    sent: value.join(","),
  };
}

test(
  "a Listbox takes every step of its model from every state: which options it shows, chooses and disables, and the hidden input",
  { tags: ["rule:restated-model-listbox-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
    const taken = await takeEveryStepFromAStart(graph, async ({ start, steps, edge }) => {
      const trail = `${start.id}: ${steps.map(({ label }) => label).join(", ")}`;
      const app = mounted(varsOf(graph, start.id));
      expect(await app.take(steps), trail).toEqual(shownIn(varsOf(graph, edge.to)));
    });
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);

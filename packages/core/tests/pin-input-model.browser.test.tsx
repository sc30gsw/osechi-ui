import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import type { TlaValue, Vars } from "../../../scripts/formal/tla-value.ts";

const { PinInput } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.pinInput;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const codeIn = (row: TlaValue) => (row as string[]).filter((cell) => cell === "a").join("");

function mountedIn(vars: Vars) {
  const holds = vars.app === "holds";
  const [code, setCode] = createSignal(codeIn(vars.cells));
  const [onPage, setOnPage] = createSignal(true);
  const outside = document.body.appendChild(document.createElement("button"));
  const form = document.body.appendChild(document.createElement("form"));
  let takes = true;
  let completed = false;
  const hears = {
    onChange: (next: string) => {
      if (takes) setCode(next);
    },
    onComplete: () => {
      completed = true;
    },
  };
  const dispose = render(
    () => (
      <Show when={onPage()}>
        {holds ? (
          <PinInput length={3} type={/^a+$/} value={code()} {...hears} />
        ) : (
          <PinInput length={3} type={/^a+$/} defaultValue={codeIn(vars.cells)} {...hears} />
        )}
      </Show>
    ),
    form,
  );
  flush();
  const inputs = [...form.querySelectorAll<HTMLInputElement>('input:not([type="hidden"])')];
  const place = () => inputs.findIndex((input) => input === document.activeElement);
  const at = () => inputs[place()];
  const press = (key: string) =>
    at().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  const typed = (text: string) => {
    const input = at();
    if (!press(text)) return;
    input.value = text;
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  const paste = (text: string) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    at().dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
    );
  };
  const steps: Record<string, (parameter: TlaValue) => unknown> = {
    type: () => typed("a"),
    typeAgain: () => typed("a"),
    mistype: () => typed("x"),
    delete: () => press("Delete"),
    backspace: () => press("Backspace"),
    backOver: () => press("Backspace"),
    right: () => press("ArrowRight"),
    left: () => press("ArrowLeft"),
    pasteTwo: () => paste("a a"),
    pasteAll: () => paste("aaaa"),
    blur: () => outside.focus(),
    press: (to) => inputs[Number(to) - 1].focus(),
    write: (filled) => setCode("a".repeat(Number(filled))),
    resetTheForm: () => form.reset(),
    settle: settled,
    leave: () => setOnPage(false),
  };
  return {
    take: async (edges: readonly GraphEdge[]) => {
      for (const { action, parameters } of edges) {
        completed = false;
        takes = parameters[0] !== "refused";
        const done = steps[action](parameters[0]);
        flush();
        if (action === "settle") await done;
      }
      const seen = () => ({
        page: inputs[0].isConnected ? "live" : "left",
        shows: inputs.map(({ value }) => value || "none"),
      });
      const shown = { ...seen(), focus: place() + 1, completed };
      dispose();
      await settled();
      const afterItLeft = seen().shows;
      form.remove();
      outside.remove();
      return { shown, afterItLeft };
    },
  };
}

test(
  "a PinInput takes every step of its model from every state: what the cells show, the one with the focus and whether the code was told complete, and it writes nothing after it left",
  { tags: ["rule:restated-model-pin-input-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
    const starts = graph.initial.map((start) => ({
      start,
      reaches: new Set(reachedFrom(graph, start.id)),
    }));
    const pathTo = (id: string) =>
      starts
        .filter(({ reaches }) => reaches.has(id))
        .map(({ start }) => ({ start, path: pathBetween(graph, start.id, id) }))
        .reduce((best, each) => (each.path.length < best.path.length ? each : best));
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    let taken = 0;
    for (const from of graph.states.keys()) {
      const { start, path } = pathTo(from);
      for (const edge of graph.out.get(from) ?? []) {
        const app = mountedIn(varsOf(graph, start.id));
        await settled();
        const steps = [...path, edge];
        const trail = `${start.id}: ${steps.map(({ label }) => label).join(", ")}`;
        const { page, shows, focus, completed } = varsOf(graph, edge.to);
        expect(await app.take(steps), trail).toEqual({
          shown: { page, shows, focus, completed },
          afterItLeft: shows,
        });
        taken += 1;
      }
    }
    window.removeEventListener("error", hear);
    expect(errors, "uncaught").toEqual([]);
    expect(taken).toBe([...graph.out.values()].flat().length);
  },
);

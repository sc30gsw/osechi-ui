import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import type { TlaValue, Vars } from "../../../scripts/formal/tla-value.ts";

const { PinInput } = (await import("#/dist/index.js")) as typeof Library;

const model = formalModels.pinInput;

type Graph = Awaited<ReturnType<typeof modelGraph>>;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const whole = "aba";

const codeIn = (row: TlaValue) => (row as string[]).filter((cell) => cell !== "none").join("");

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
          <PinInput length={3} type={/^[ab]+$/} value={code()} {...hears} />
        ) : (
          <PinInput length={3} type={/^[ab]+$/} defaultValue={codeIn(vars.cells)} {...hears} />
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
  const typed = (character: string, beside: boolean) => {
    const input = at();
    if (!press(character)) return;
    input.value = beside ? `${input.value}${character}` : character;
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  const paste = (text: string) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", text);
    at().dispatchEvent(
      new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }),
    );
  };
  const steps: Record<string, (parameter: TlaValue, cell: string) => unknown> = {
    type: (character) => typed(character as string, false),
    add: (character) => typed(character as string, true),
    typeAgain: (_, cell) => typed(cell, false),
    mistype: () => typed("x", false),
    addWrong: () => typed("x", true),
    delete: () => press("Delete"),
    backspace: () => press("Backspace"),
    backOver: () => press("Backspace"),
    right: () => press("ArrowRight"),
    left: () => press("ArrowLeft"),
    pasteTwo: () => paste("a b"),
    pasteAll: () => paste("abab"),
    blur: () => outside.focus(),
    press: (to) => inputs[Number(to) - 1].focus(),
    write: (filled) => setCode(whole.slice(0, Number(filled))),
    resetTheForm: () => form.reset(),
    settle: settled,
    leave: () => setOnPage(false),
  };
  const seen = () => ({
    page: inputs[0].isConnected ? "live" : "left",
    shows: inputs.map(({ value }) => value || "none"),
    focus: place() + 1,
    completed,
  });
  return {
    take: async ({ action, parameters }: GraphEdge, from: Vars) => {
      completed = false;
      takes = parameters.at(-1) !== "refused";
      const done = steps[action](parameters[0], (from.cells as string[])[Number(from.focus) - 1]);
      flush();
      if (action === "settle") await done;
      return seen();
    },
    leave: async () => {
      dispose();
      await settled();
      const { shows } = seen();
      form.remove();
      outside.remove();
      return shows;
    },
  };
}

function nextUntaken(graph: Graph, from: string, untaken: ReadonlyMap<string, GraphEdge[]>) {
  const before = new Map<string, GraphEdge | undefined>([[from, undefined]]);
  for (const id of before.keys()) {
    const [fresh] = untaken.get(id) ?? [];
    if (fresh !== undefined) {
      const path = [fresh];
      for (let edge = before.get(id); edge !== undefined; edge = before.get(edge.from)) {
        path.unshift(edge);
      }
      return path;
    }
    for (const edge of graph.out.get(id) ?? []) {
      if (!before.has(edge.to)) before.set(edge.to, edge);
    }
  }
  return undefined;
}

test(
  "a PinInput takes every step of its model from every state: what the cells show, the one with the focus and whether the code was told complete, and it writes nothing after it left",
  { tags: ["rule:restated-model-pin-input-tied"], timeout: 120_000 },
  async () => {
    const graph = await modelGraph(model);
    const untaken = new Map([...graph.out].map(([id, edges]) => [id, [...edges]]));
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    for (const { id: start } of graph.initial) {
      for (let first = nextUntaken(graph, start, untaken); first !== undefined;) {
        const app = mountedIn(varsOf(graph, start));
        await settled();
        const trail: string[] = [];
        let at = start;
        for (let path: GraphEdge[] | undefined = first; path !== undefined;) {
          for (const edge of path) {
            trail.push(edge.label);
            const { page, shows, focus, completed } = varsOf(graph, edge.to);
            const seen = await app.take(edge, varsOf(graph, at));
            const told = { page, shows, focus, completed };
            if (JSON.stringify(seen) !== JSON.stringify(told)) {
              expect(seen, `${start}: ${trail.slice(-12).join(", ")}`).toEqual(told);
            }
            const left = untaken.get(at)?.filter((each) => each !== edge) ?? [];
            untaken.set(at, left);
            at = edge.to;
          }
          path = nextUntaken(graph, at, untaken);
        }
        expect(await app.leave(), "after it left").toEqual(varsOf(graph, at).shows);
        first = nextUntaken(graph, start, untaken);
      }
    }
    window.removeEventListener("error", hear);
    expect(errors, "uncaught").toEqual([]);
    expect([...untaken.values()].flat(), "steps not taken").toEqual([]);
  },
);

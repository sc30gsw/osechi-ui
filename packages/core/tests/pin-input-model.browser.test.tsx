import { render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { pasteInto } from "../../primitives/spec/paste.ts";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { keyOf, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { PinInput } = (await import("#/dist/index.js")) as typeof Library;

const model = "formal/pin-input/PinInput.tla.ts";

const wrongCharacter = "-";

const writtenCodes: Readonly<Record<string, string>> = {
  nothing: "",
  two: "ab",
  whole: "aba",
  gap: " ba",
};

type Graph = Awaited<ReturnType<typeof modelGraph>>;

const settled = () => new Promise((resolve) => setTimeout(resolve));

const codeIn = (row: TlaValue) =>
  (row as string[]).map((cell) => (cell === "none" ? " " : cell)).join("");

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
  const paste = (text: string) => pasteInto(at(), text);
  const steps: Record<string, (parameter: TlaValue, cell: string) => unknown> = {
    type: (character) => typed(character as string, false),
    add: (character) => typed(character as string, true),
    typeAgain: (_, cell) => typed(cell, false),
    mistype: () => typed(wrongCharacter, false),
    addWrong: () => typed(wrongCharacter, true),
    erase: () => press("Delete"),
    backspace: () => press("Backspace"),
    backOver: () => press("Backspace"),
    right: () => press("ArrowRight"),
    left: () => press("ArrowLeft"),
    pasteTwo: () => paste("a b"),
    pasteAll: () => paste("abab"),
    blur: () => outside.focus(),
    press: (to) => inputs[Number(to) - 1].focus(),
    write: (name) => setCode(writtenCodes[name as string]),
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

function nextUntaken(graph: Graph, from: string, untaken: StepsLeft["untaken"]) {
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

const withoutCompleted = (graph: Graph, id: string) =>
  keyOf({ ...varsOf(graph, id), completed: false });

function statesAlike(graph: Graph, ids: readonly string[]) {
  const stepsOf = (id: string) => (graph.out.get(id) ?? []).map(({ label, to }) => [label, to]);
  const alike = Map.groupBy(ids, (id) => withoutCompleted(graph, id));
  for (const [first, ...others] of alike.values()) {
    for (const other of others) {
      expect(stepsOf(other), `${other} steps as ${first}`).toEqual(stepsOf(first));
    }
  }
  return (id: string) => alike.get(withoutCompleted(graph, id)) ?? [];
}

type StepsLeft = {
  readonly untaken: Map<string, readonly GraphEdge[]>;
  readonly alike: (id: string) => readonly string[];
};

async function takeWhatIsLeft(graph: Graph, start: string, { untaken, alike }: StepsLeft) {
  const app = mountedIn(varsOf(graph, start));
  await settled();
  const trail: string[] = [];
  let at = start;
  const take = async (edge: GraphEdge) => {
    trail.push(edge.label);
    const { page, shows, focus, completed } = varsOf(graph, edge.to);
    const seen = await app.take(edge, varsOf(graph, at));
    const told = { page, shows, focus, completed };
    if (JSON.stringify(seen) !== JSON.stringify(told)) {
      expect(seen, `${start}: ${trail.slice(-12).join(", ")}`).toEqual(told);
    }
    for (const id of alike(at)) {
      untaken.set(id, untaken.get(id)?.filter(({ label }) => label !== edge.label) ?? []);
    }
    at = edge.to;
  };
  for (
    let path = nextUntaken(graph, at, untaken);
    path !== undefined;
    path = nextUntaken(graph, at, untaken)
  ) {
    for (const edge of path) await take(edge);
  }
  expect(await app.leave(), "after it left").toEqual(varsOf(graph, at).shows);
}

test.each([
  { holds: false, whose: "that holds its own code" },
  { holds: true, whose: "whose app holds the code" },
])(
  "a PinInput $whose takes every step of its model from every state: what the cells show, the one with the focus and whether the code was told complete, and it writes nothing after it left",
  { tags: ["rule:restated-model-pin-input-tied"], timeout: 120_000 },
  async ({ holds }) => {
    const graph = await modelGraph(model);
    const isOfThisHalf = ({ vars }: { vars: Vars }) => (vars.app === "holds") === holds;
    const ids = [...graph.states.values()].filter(isOfThisHalf).map(({ id }) => id);
    const untaken = new Map(ids.map((id) => [id, graph.out.get(id) ?? []]));
    const alike = statesAlike(graph, ids);
    const errors: string[] = [];
    const hear = (event: ErrorEvent) => void errors.push(event.message);
    window.addEventListener("error", hear);
    for (const { id: start } of graph.initial.filter(isOfThisHalf)) {
      while (nextUntaken(graph, start, untaken) !== undefined) {
        await takeWhatIsLeft(graph, start, { untaken, alike });
      }
    }
    window.removeEventListener("error", hear);
    expect(errors, "uncaught").toEqual([]);
    expect([...untaken.values()].flat(), "steps not taken").toEqual([]);
  },
);

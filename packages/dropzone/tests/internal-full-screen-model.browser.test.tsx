import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { createFilesOverPage } from "#/src/internal-full-screen.ts";
import { drag } from "../../../tests/support/file-events.ts";
import { onTeardown, unmount } from "#/tests/support/harness.tsx";

const graph = await modelGraph(formalModels.dropzoneFullScreen);
const [start] = graph.initial;
if (start === undefined) throw new Error("the full-screen dropzone model has no first state.");

function textData(): DataTransfer {
  const data = new DataTransfer();
  data.setData("text/plain", "words");
  return data;
}

function modelledPage() {
  const [active, setActive] = createSignal(true);
  const elements = new Map<string, HTMLElement>();
  const elementOf = (name: string) => {
    const existing = elements.get(name);
    if (existing !== undefined) return existing;
    const made = document.body.appendChild(document.createElement("div"));
    elements.set(name, made);
    return made;
  };
  const shows = createRoot((dispose) => {
    onTeardown(() => {
      dispose();
      for (const element of elements.values()) element.remove();
    });
    return createFilesOverPage(active);
  });
  flush();
  const held: { under?: string; data?: DataTransfer } = {};
  const leave = () => {
    const under = held.under === undefined ? undefined : elements.get(held.under);
    if (under !== undefined) drag(under, "dragleave", held.data);
  };
  const enter = (name: string) => drag(elementOf(name), "dragenter", held.data);
  const come = (data: DataTransfer | undefined) => (name: string) => {
    held.data = data;
    enter(name);
    held.under = name;
  };
  const steps: Readonly<Record<string, (name: string) => void>> = {
    come: come(undefined),
    text: come(textData()),
    move: (name) => {
      enter(name);
      leave();
      held.under = name;
    },
    goAway: () => {
      leave();
      held.under = undefined;
    },
    release: () => {
      drag(elementOf(held.under ?? ""), "drop", held.data);
      held.under = undefined;
    },
    removeUnderIt: () => {
      elementOf("page").remove();
      elements.delete("page");
    },
    switchActive: () => setActive((isActive) => !isActive),
  };
  return (label: string) => {
    const [verb = "", name = ""] = label.split("_");
    const step = steps[verb];
    if (step === undefined) throw new Error(`the page takes no step ${label}.`);
    step(name);
    flush();
    return shows();
  };
}

test(
  "every step the full-screen dropzone model takes shows and hides it as the model says, on a real page",
  { tags: ["rule:restated-model-dropzone-tied"] },
  () => {
    const wrong: string[] = [];
    let taken = 0;
    for (const [from, edges] of graph.out) {
      const path = pathBetween(graph, start.id, from).map(({ label }) => label);
      for (const { label, to } of edges) {
        const take = modelledPage();
        for (const before of path) take(before);
        if (take(label) !== varsOf(graph, to).shown) wrong.push([...path, label].join(" "));
        taken += 1;
        unmount();
      }
    }
    expect(taken).toBeGreaterThan(graph.states.size);
    expect(wrong).toEqual([]);
  },
);

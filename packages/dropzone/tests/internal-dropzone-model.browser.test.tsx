import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { formalModels } from "../../../scripts/formal-models.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import { modelGraph, pathBetween, varsOf } from "../../primitives/tests/support/model-graph.ts";
import {
  dataOf,
  drag,
  filesOnRequest,
  nativeDialogs,
  paste,
  pick,
  png,
} from "../../../tests/support/file-events.ts";
import { settled, unmount, zoneWith } from "#/tests/support/harness.tsx";

const graph = await modelGraph(formalModels.dropzone);
const [start] = graph.initial;
if (start === undefined) throw new Error("the dropzone model has no first state.");

type Going = { arrive: (files: File[]) => void; fail: (error: unknown) => void };

const filesOfVerdict = {
  idle: [],
  accept: [png()],
  reject: [new File(["x"], "a.txt", { type: "text/plain" })],
};

function modelledZone() {
  const requests = filesOnRequest();
  const [takesFiles, setTakesFiles] = createSignal(true);
  const zone = zoneWith({
    accept: ["image/png"],
    getFilesFromEvent: requests.getFilesFromEvent,
    get takesFiles() {
      return takesFiles();
    },
  });
  nativeDialogs(zone.input);
  const reads = new Map<string, Going>();
  const start = (read: string, act: () => void) => {
    act();
    const [going, ...others] = requests.waiting.splice(0);
    if (going === undefined || others.length > 0) throw new Error("a step starts one read.");
    reads.set(read, going);
  };
  const end = (read: string, act: (going: Going) => void) => {
    const going = reads.get(read);
    if (going === undefined) throw new Error(`read ${read} is not going.`);
    reads.delete(read);
    act(going);
  };
  const judge = (verdict: keyof typeof filesOfVerdict) => (read: string) =>
    end(read, (going) => going.arrive(filesOfVerdict[verdict]));
  const steps: Readonly<Record<string, (read: string) => void>> = {
    enter: (read) => start(read, () => drag(zone.root, "dragenter")),
    enterIgnored: () => drag(zone.root, "dragenter"),
    leave: () => {
      for (const _entered of Array.from({ length: 12 })) drag(zone.root, "dragleave");
    },
    drop: (read) => start(read, () => drag(zone.root, "drop")),
    dropIgnored: () => drag(zone.root, "drop"),
    paste: (read) => start(read, () => paste(zone.root, dataOf([png()]))),
    openDialog: () => zone.controller.open(),
    cancelDialog: () => zone.input.dispatchEvent(new Event("cancel")),
    pick: (read) => start(read, () => pick(zone.input, [png()])),
    pickIgnored: () => pick(zone.input, [png()]),
    idle: judge("idle"),
    accept: judge("accept"),
    reject: judge("reject"),
    arrive: (read) => end(read, (going) => going.arrive([png(`${read}.png`)])),
    fail: (read) => end(read, (going) => going.fail("unreadable")),
    switchDisabled: () => setTakesFiles((takes) => !takes),
  };
  return async ({ label }: GraphEdge) => {
    zone.calls.length = 0;
    const [verb = "", read = ""] = label.split("_");
    const step = steps[verb];
    if (step === undefined) throw new Error(`the page takes no step ${label}.`);
    step(read);
    flush();
    for (const _round of Array.from({ length: 12 })) await Promise.resolve();
    flush();
    if (requests.waiting.length > 0) throw new Error(`${label} started a read of its own.`);
    return {
      seen: zone.controller.shown(),
      called: zone.calls.find((call) => call.startsWith("drop "))?.slice(5, 6) ?? "0",
    };
  };
}

test(
  "every step the dropzone model takes shows the verdict and calls onDrop for the read the model says, on a real element",
  { tags: ["rule:restated-model-dropzone-tied"] },
  async () => {
    const quiet = (event: ErrorEvent) => event.preventDefault();
    window.addEventListener("error", quiet);
    const wrong: string[] = [];
    let taken = 0;
    for (const [from, edges] of graph.out) {
      const path = pathBetween(graph, start.id, from);
      for (const edge of edges) {
        const take = modelledZone();
        for (const before of path) await take(before);
        const got = await take(edge);
        const { seen, called } = varsOf(graph, edge.to);
        if (got.seen !== seen || Number(got.called) !== called) {
          wrong.push(
            `${path.map(({ label }) => label).join(" ")} > ${edge.label}: ${JSON.stringify(got)}`,
          );
        }
        taken += 1;
        unmount();
      }
    }
    await settled();
    window.removeEventListener("error", quiet);
    expect(taken).toBeGreaterThan(graph.states.size);
    expect(wrong).toEqual([]);
  },
);

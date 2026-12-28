import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  recordIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  createLocalStorage,
  removeLocalStorageValue,
  type StorageReturn,
  writeLocalStorageValue,
} from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { attached, reported } from "#/tests/support/dom.ts";
import { modelGraph, varsOf } from "#/tests/support/model-graph.ts";
import { replaced } from "#/tests/support/replace.ts";

const key = "kept";

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

test("a value equal to the one it shows, heard from another hook, changes nothing", () => {
  const { seen, setValue } = mount(() => {
    const [value] = createLocalStorage({ key, defaultValue: { page: 1 } });
    const [, setValue] = createLocalStorage({ key, defaultValue: { page: 1 } });
    return { seen: watch(value), setValue };
  });

  setValue({ page: 1 });
  flush();
  expect(seen).toEqual([{ page: 1 }]);
  setValue({ page: 2 });
  flush();
  expect(seen).toEqual([{ page: 1 }, { page: 2 }]);
});

const model = await modelGraph("formal/storage/Storage.tla.ts");
const inStorage = "the storage replay";

type Move = { edge: GraphEdge; to: string };
type Way = { from: string; path: readonly Move[]; move: Move };

function member(vars: Vars, record: string, name: string): string {
  return stringIn(recordIn(vars[record], inStorage)[name], inStorage);
}

function movesFrom(id: string): Move[] {
  return (model.out.get(id) ?? []).map((edge) => {
    if (edge.action !== "start") return { edge, to: edge.to };
    const settled = model.out
      .get(edge.to)
      ?.find(
        ({ action, parameters }) => action === "settle" && parameters[0] === edge.parameters[0],
      );
    if (settled === undefined) throw new Error(`the model does ${edge.label} and never settles.`);
    return { edge, to: settled.to };
  });
}

function seenHere(id: string): string {
  const vars = varsOf(model, id);
  const hears = Array.isArray(vars.waiting) && vars.waiting.includes("here");
  return keyOf([
    vars.stored,
    hears,
    ...["first", "second"].flatMap((hook) => [
      member(vars, "phase", hook),
      member(vars, "held", hook),
    ]),
  ]);
}

function waysFrom(start: string): Way[] {
  const paths = new Map<string, readonly Move[]>([[start, []]]);
  const ways = new Map<string, Way>();
  for (const [from, path] of paths) {
    for (const move of movesFrom(from)) {
      if (!paths.has(move.to)) paths.set(move.to, [...path, move]);
      const way = keyOf([seenHere(from), move.edge.label, seenHere(move.to)]);
      if (!ways.has(way)) ways.set(way, { from, path, move });
    }
  }
  return [...ways.values()];
}

function pageOf(start: Vars, theirs: Storage, heard: readonly Event[]) {
  const text = (value: string) => (value === "none" ? undefined : JSON.stringify(value));
  const write = (storage: Storage, value: string) => {
    const next = text(value);
    if (next === undefined) storage.removeItem(key);
    else storage.setItem(key, next);
  };
  const hooks: Partial<Record<string, StorageReturn<string | undefined>>> = {};
  const refused = booleanIn(start.refused, inStorage);
  const second = stringIn(start.secondDefault, inStorage);
  const setups = {
    first: { key, defaultValue: "a" },
    second: {
      key,
      sync: booleanIn(start.secondFollows, inStorage),
      ...(second === "none" ? {} : { defaultValue: second }),
    },
  };
  const sent = { count: 0 };
  write(localStorage, stringIn(start.stored, inStorage));
  const heardAll = () =>
    reported(() => heard.length === sent.count, "each change the other page made");
  const elsewhere = (from: Vars, after: Vars) => {
    if (after.stored === from.stored) return;
    write(theirs, stringIn(after.stored, inStorage));
    sent.count += 1;
  };
  const withoutHook: Partial<Record<string, () => void>> = {
    writeHere: () => writeLocalStorageValue({ key, value: "x" }),
    dropHere: () => removeLocalStorageValue({ key }),
  };
  const byHook = (action: string, name: "first" | "second") => {
    if (action === "start") hooks[name] = mount(() => createLocalStorage<string>(setups[name]));
    const [, setValue, removeValue] = hooks[name] ?? [];
    if (action === "set") setValue?.("x");
    if (action === "unset") setValue?.(undefined);
    if (action === "remove") removeValue?.();
  };
  return {
    take: async (from: Vars, { edge, to }: Move) => {
      const { action } = edge;
      const [name] = edge.parameters;
      const plain = withoutHook[action];
      if (plain) plain();
      else if (name === "here") await heardAll();
      else if (name === "elsewhere") elsewhere(from, varsOf(model, to));
      else if (name === "first" || name === "second") byHook(action, name);
      flush();
    },
    shown: () => [
      ...(refused ? [] : [localStorage.getItem(key)]),
      ...["first", "second"].map((name) => hooks[name]?.[0]()),
    ],
    modelled: (vars: Vars) => [
      ...(refused ? [] : [text(stringIn(vars.stored, inStorage)) ?? null]),
      ...["first", "second"].map((name) => {
        const value = member(vars, "held", name);
        return value === "none" ? undefined : value;
      }),
    ],
    settled: heardAll,
  };
}

for (const start of model.initial) {
  const refused = booleanIn(start.vars.refused, inStorage);
  const follows = booleanIn(start.vars.secondFollows, inStorage);
  const secondDefault = stringIn(start.vars.secondDefault, inStorage);
  const stored = stringIn(start.vars.stored, inStorage);
  test(
    `every step the storage model takes with the storage ${refused ? "refused" : "allowed"}, ${stored} stored, and a second hook that ${follows ? "follows" : "does not follow"} and has the default ${secondDefault}, leaves in the storage and in both hooks what the model says`,
    { tags: ["rule:restated-model-storage-tied"] },
    async () => {
      const frame = attached(document.createElement("iframe"));
      const theirs = frame.contentWindow?.localStorage;
      if (!theirs) throw new Error("the frame has no storage");
      const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      const wrong: string[] = [];
      const ways = waysFrom(start.id);
      expect(ways).not.toEqual([]);
      for (const { from, path, move } of ways) {
        const heard: Event[] = [];
        const hear = (event: Event) => heard.push(event);
        window.addEventListener("storage", hear, true);
        const page = pageOf(start.vars, theirs, heard);
        const restore = refused ? replaced(window, "localStorage", undefined) : () => undefined;
        try {
          let at = start.id;
          for (const step of [...path, move]) {
            await page.take(varsOf(model, at), step);
            at = step.to;
          }
          const got = page.shown();
          const expected = page.modelled(varsOf(model, move.to));
          if (keyOf(got) !== keyOf(expected)) {
            wrong.push(
              `from ${keyOf(varsOf(model, from))}, ${move.edge.label}: ${keyOf(got)}, not ${keyOf(expected)}`,
            );
          }
          await page.settled();
        } finally {
          unmount();
          restore();
          window.removeEventListener("storage", hear, true);
          localStorage.clear();
        }
      }
      expect(wrong).toEqual([]);
      if (refused) expect(warned).toHaveBeenCalled();
      else expect(warned).not.toHaveBeenCalled();
      warned.mockRestore();
    },
  );
}

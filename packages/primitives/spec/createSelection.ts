import { NotReadyError } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { lateOptions, pageThatWaits } from "#/spec/loading.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { SelectionOptions } from "#/src/index.ts";

type Page = Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">;

const abc = ["a", "b", "c"];

function selectionOf({ library, mount, flush }: Page, options: SelectionOptions<string>) {
  const [selection, handlers] = mount(() => library.createSelection(options));
  const after = (request: () => void) => {
    request();
    flush();
    return selection();
  };
  return { selection, handlers, after };
}

export const createSelectionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createSelection.initial.empty",
      says: "starts with nothing selected",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { selection, handlers } = selectionOf(env, { data: abc });
        expect([selection(), handlers.isSomeSelected(), handlers.isAllSelected()]).toEqual([
          [],
          false,
          false,
        ]);
      },
    },
    {
      id: "createSelection.initial.default-selection",
      says: "starts with defaultSelection, read once, each item once",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [defaultSelection, setDefaultSelection] = env.createSignal(["b", "a", "b"]);
        const { selection } = selectionOf(env, { data: abc, defaultSelection });
        setDefaultSelection([]);
        env.flush();
        expect(selection()).toEqual(["b", "a"]);
      },
    },
    {
      id: "createSelection.requests.select-and-deselect",
      says: "select adds an item after the others and deselect takes it out",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { handlers, after } = selectionOf(env, { data: abc });
        expect(after(() => handlers.select("c"))).toEqual(["c"]);
        expect(after(() => handlers.select("a"))).toEqual(["c", "a"]);
        expect(after(() => handlers.deselect("c"))).toEqual(["a"]);
      },
    },
    {
      id: "createSelection.requests.toggle",
      says: "toggle selects an item that is not selected and deselects one that is",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { handlers, after } = selectionOf(env, { data: abc });
        expect(after(() => handlers.toggle("b"))).toEqual(["b"]);
        expect(after(() => handlers.toggle("b"))).toEqual([]);
      },
    },
    {
      id: "createSelection.requests.set-and-reset",
      says: "setSelection replaces the selection, each item once, and resetSelection clears it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { handlers, after } = selectionOf(env, { data: abc, defaultSelection: ["a"] });
        expect(after(() => handlers.setSelection(["c", "b", "c"]))).toEqual(["c", "b"]);
        expect(after(handlers.resetSelection)).toEqual([]);
      },
    },
    {
      id: "createSelection.requests.unchanged-keeps-the-array",
      says: "keeps the same array after a request that changes nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { selection, handlers, after } = selectionOf(env, {
          data: abc,
          defaultSelection: ["a"],
        });
        const before = selection();
        expect(after(() => handlers.select("a"))).toBe(before);
        expect(after(() => handlers.deselect("b"))).toBe(before);
        expect(after(() => handlers.setSelection(["a"]))).toBe(before);
      },
    },
    {
      id: "createSelection.verdicts.follow-data-and-selection",
      says: "isAllSelected says whether every item of data is selected and isSomeSelected whether one is, and items outside data count for neither",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [data, setData] = env.createSignal(abc);
        const { handlers, after } = selectionOf(env, { data, defaultSelection: ["z"] });
        const verdicts = () => [handlers.isAllSelected(), handlers.isSomeSelected()];
        expect(verdicts()).toEqual([false, false]);
        after(() => handlers.select("a"));
        expect(verdicts()).toEqual([false, true]);
        after(() => setData(["a"]));
        expect(verdicts()).toEqual([true, true]);
      },
    },
    {
      id: "createSelection.verdicts.empty-data",
      says: "both give false while data is empty",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { handlers } = selectionOf(env, { data: [], defaultSelection: ["a"] });
        expect([handlers.isAllSelected(), handlers.isSomeSelected()]).toEqual([false, false]);
      },
    },
    {
      id: "createSelection.data.keeps-the-selection",
      says: "keeps the selection when data changes, items that left data too",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [data, setData] = env.createSignal(abc);
        const { after } = selectionOf(env, { data, defaultSelection: ["a", "b"] });
        expect(after(() => setData(["b"]))).toEqual(["a", "b"]);
      },
    },
    {
      id: "createSelection.data.resets",
      says: "clears the selection for a new data array while resetSelectionOnDataChange is on, and when it turns on",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [data, setData] = env.createSignal(abc);
        const [resets, setResets] = env.createSignal(true);
        const { handlers, after } = selectionOf(env, {
          data,
          defaultSelection: ["a"],
          resetSelectionOnDataChange: resets,
        });
        expect(after(() => setData(["a", "b"]))).toEqual([]);
        after(() => setResets(false));
        expect(after(() => handlers.select("b"))).toEqual(["b"]);
        expect(after(() => setResets(true))).toEqual([]);
      },
    },
    {
      id: "createSelection.options.loading",
      says: "waits for data and defaultSelection that are still loading, then shows the selection, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const option of ["data", "defaultSelection"] as const) {
          const { late, load } = lateOptions(env);
          const shown = pageThatWaits(env, () => {
            const [selection] = env.library.createSelection<string>({
              data: abc,
              defaultSelection: ["a", "b"],
              [option]: late(["a", "b"]),
            });
            return () => selection().join(" ");
          });
          expect(shown.text()).toBe("loading");
          await load(() => expect(shown.text()).not.toBe("loading"));
          expect([shown.text(), shown.bodies()]).toEqual(["a b", 1]);
        }
      },
    },
    {
      id: "createSelection.options.loading-request",
      says: "a request made while data or defaultSelection is still loading throws Solid's NotReadyError and changes nothing, and one made while resetSelectionOnDataChange loads is kept",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const option of ["data", "defaultSelection"] as const) {
          const { late, load } = lateOptions(env);
          const loading = env.mount(() => late(["a"]));
          const { selection, handlers, after } = selectionOf(env, {
            data: abc,
            defaultSelection: ["a"],
            [option]: loading,
          });
          for (const request of [
            () => handlers.select("b"),
            () => handlers.deselect("a"),
            () => handlers.toggle("a"),
            () => handlers.setSelection(["b"]),
            handlers.resetSelection,
          ]) {
            expect(request).toThrow(NotReadyError);
          }
          await load(loading);
          expect(selection()).toEqual(["a"]);
          expect(after(() => handlers.select("b"))).toEqual(["a", "b"]);
        }
        const { late, load } = lateOptions(env);
        const resets = env.mount(() => late(true));
        const { selection, handlers } = selectionOf(env, {
          data: abc,
          resetSelectionOnDataChange: resets,
        });
        handlers.select("b");
        await load(resets);
        expect(selection()).toEqual(["b"]);
      },
    },
    {
      id: "createSelection.lifecycle.owner-gone",
      says: "once its owner is disposed every request does nothing, and reads no option",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [data, setData] = env.createSignal<{ ids: string[] } | undefined>({ ids: abc });
        const { selection, handlers } = selectionOf(env, {
          data: () => {
            const given = data();
            if (given === undefined) throw new Error("read after its owner");
            return given.ids;
          },
          defaultSelection: ["a"],
        });
        expect(selection()).toEqual(["a"]);
        env.unmount();
        setData(undefined);
        env.flush();
        handlers.select("b");
        handlers.deselect("a");
        handlers.toggle("a");
        handlers.setSelection(["b"]);
        handlers.resetSelection();
        env.flush();
        expect(selection()).toEqual(["a"]);
      },
    },
    {
      id: "createSelection.server.initial-value",
      says: "renders defaultSelection and both verdicts on the server without a browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const [selection, handlers] = env.library.createSelection({
            data: ["a", "b"],
            defaultSelection: ["a"],
          });
          see(selection(), handlers.isAllSelected(), handlers.isSomeSelected());
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([["a"], false, true]);
      },
    },
  ],
};

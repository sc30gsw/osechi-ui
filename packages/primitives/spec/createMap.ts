import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createMapSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMap.initial.entries",
      says: "starts with the entries given, read once, or empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [initial, setInitial] = createSignal<[string, number][]>([
          ["a", 1],
          ["b", 2],
        ]);
        const map = mount(() => library.createMap(initial));
        const empty = mount(() => library.createMap<string, number>());
        setInitial([]);
        flush();
        expect([[...map()], [...empty()]]).toEqual([
          [
            ["a", 1],
            ["b", 2],
          ],
          [],
        ]);
      },
    },
    {
      id: "createMap.set.adds-or-replaces",
      says: "set adds a key at the end, and replaces the value of a key in its place",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap<string, number>());
        map().set("a", 1);
        flush();
        map().set("b", 2);
        flush();
        map().set("a", 3);
        flush();
        expect([...map()]).toEqual([
          ["a", 3],
          ["b", 2],
        ]);
      },
    },
    {
      id: "createMap.delete.removes-one-entry",
      says: "delete removes one entry and says whether it was there",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() =>
          library.createMap([
            ["a", 1],
            ["b", 2],
          ]),
        );
        expect([map().delete("a"), map().delete("missing")]).toEqual([true, false]);
        flush();
        expect([...map()]).toEqual([["b", 2]]);
      },
    },
    {
      id: "createMap.clear.removes-every-entry",
      says: "clear removes every entry",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() =>
          library.createMap([
            ["a", 1],
            ["b", 2],
          ]),
        );
        map().clear();
        flush();
        expect(map().size).toBe(0);
      },
    },
    {
      id: "createMap.instance.new-after-each-change",
      says: "set, delete and clear each make the accessor return a new Map",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap([["a", 1]]));
        const seen = [map()];
        map().set("b", 2);
        flush();
        seen.push(map());
        map().delete("b");
        flush();
        seen.push(map());
        map().clear();
        flush();
        seen.push(map());
        expect(new Set(seen).size).toBe(4);
      },
    },
    {
      id: "createMap.instance.writes-to-the-latest",
      says: "a mutator taken from an older Map writes to the latest one",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap<string, number>());
        const older = map();
        older.set("a", 1);
        flush();
        map().set("b", 2);
        flush();
        older.set("c", 3);
        flush();
        expect([...map()]).toEqual([
          ["a", 1],
          ["b", 2],
          ["c", 3],
        ]);
      },
    },
    {
      id: "createMap.instance.keeps-what-it-showed",
      says: "a Map keeps the entries it showed, its mutators return it as the platform's do, and a change is read after the flush",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap([["a", 1]]));
        const shown = map();
        expect(shown.set("b", 2)).toBe(shown);
        expect([...map()]).toEqual([["a", 1]]);
        flush();
        expect([[...shown], [...map()]]).toEqual([
          [["a", 1]],
          [
            ["a", 1],
            ["b", 2],
          ],
        ]);
        expect(shown.set("c", 3)).toBe(shown);
      },
    },
    {
      id: "createMap.request.staged-in-one-tick",
      says: "changes made in one tick all land, each on what the ones before it left",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap<string, number>());
        map().set("a", 1);
        map().set("b", 2);
        expect([map().delete("a"), map().delete("a")]).toEqual([true, false]);
        map().set("c", 3);
        flush();
        expect([...map()]).toEqual([
          ["b", 2],
          ["c", 3],
        ]);
      },
    },
    {
      id: "createMap.request.unchanged-writes-nothing",
      says: "setting a key to the value it holds, and deleting or clearing nothing, keep the same Map",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const map = mount(() => library.createMap([["a", 1]]));
        const empty = mount(() => library.createMap<string, number>());
        const before = [map(), empty()];
        map().set("a", 1);
        map().delete("missing");
        empty().clear();
        flush();
        expect(map()).toBe(before[0]);
        expect(empty()).toBe(before[1]);
      },
    },
    {
      id: "createMap.server.initial-value",
      says: "shows the initial entries on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const map = library.createMap([["a", 1]]);
            shown.push(...map());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual([["a", 1]]);
      },
    },
  ],
};

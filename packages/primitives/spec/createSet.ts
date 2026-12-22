import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createSetSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createSet.initial.values",
      says: "starts with the members given, read once, or empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [initial, setInitial] = createSignal<string[]>(["a", "b"]);
        const set = mount(() => library.createSet(initial));
        const empty = mount(() => library.createSet<string>());
        setInitial([]);
        flush();
        expect([[...set()], [...empty()]]).toEqual([["a", "b"], []]);
      },
    },
    {
      id: "createSet.add.adds-a-member",
      says: "add puts a new member at the end",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet<string>());
        set().add("a");
        flush();
        set().add("b");
        flush();
        expect([...set()]).toEqual(["a", "b"]);
      },
    },
    {
      id: "createSet.delete.removes-one-member",
      says: "delete removes one member and says whether it was there",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b"]));
        expect([set().delete("a"), set().delete("missing")]).toEqual([true, false]);
        flush();
        expect([...set()]).toEqual(["b"]);
      },
    },
    {
      id: "createSet.clear.removes-every-member",
      says: "clear removes every member",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b"]));
        set().clear();
        flush();
        expect(set().size).toBe(0);
      },
    },
    {
      id: "createSet.instance.new-after-each-change",
      says: "add, delete and clear each make the accessor return a new Set",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a"]));
        const seen = [set()];
        set().add("b");
        flush();
        seen.push(set());
        set().delete("b");
        flush();
        seen.push(set());
        set().clear();
        flush();
        seen.push(set());
        expect(new Set(seen).size).toBe(4);
      },
    },
    {
      id: "createSet.instance.writes-to-the-latest",
      says: "a mutator taken from an older Set writes to the latest one",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet<string>());
        const older = set();
        older.add("a");
        flush();
        set().add("b");
        flush();
        older.add("c");
        flush();
        expect([...set()]).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createSet.instance.keeps-what-it-showed",
      says: "a Set keeps the members it showed, its mutators return it as the platform's do, and a change is read after the flush",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a"]));
        const shown = set();
        expect(shown.add("b")).toBe(shown);
        expect([...set()]).toEqual(["a"]);
        flush();
        expect([[...shown], [...set()]]).toEqual([["a"], ["a", "b"]]);
        expect(shown.add("c")).toBe(shown);
      },
    },
    {
      id: "createSet.request.staged-in-one-tick",
      says: "changes made in one tick all land, each on what the ones before it left",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet<string>());
        set().add("a");
        set().add("b");
        expect([set().delete("a"), set().delete("a")]).toEqual([true, false]);
        set().add("c");
        flush();
        expect([...set()]).toEqual(["b", "c"]);
      },
    },
    {
      id: "createSet.request.unchanged-writes-nothing",
      says: "adding a member it holds, and deleting or clearing nothing, keep the same Set",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a"]));
        const empty = mount(() => library.createSet<string>());
        const before = [set(), empty()];
        set().add("a");
        set().delete("missing");
        empty().clear();
        flush();
        expect(set()).toBe(before[0]);
        expect(empty()).toBe(before[1]);
      },
    },
    {
      id: "createSet.algebra.union",
      says: "union returns a new plain Set with the members of both and leaves the set as it is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b", "c"]));
        const result = set().union(new Set(["b", "c", "d"]));
        flush();
        expect([...result]).toEqual(["a", "b", "c", "d"]);
        expect(Object.hasOwn(result, "add")).toBe(false);
        expect([...set()]).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createSet.algebra.intersection",
      says: "intersection returns a new plain Set with the members both hold, in the platform's order, and leaves the set as it is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b", "c"]));
        const result = set().intersection(new Set(["c", "b"]));
        flush();
        expect([...result]).toEqual(["c", "b"]);
        expect(Object.hasOwn(result, "add")).toBe(false);
        expect([...set()]).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createSet.algebra.difference",
      says: "difference returns a new plain Set with the members the other lacks and leaves the set as it is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b", "c"]));
        const result = set().difference(new Set(["b", "c", "d"]));
        flush();
        expect([...result]).toEqual(["a"]);
        expect(Object.hasOwn(result, "add")).toBe(false);
        expect([...set()]).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createSet.algebra.symmetric-difference",
      says: "symmetricDifference returns a new plain Set with the members only one of them holds and leaves the set as it is",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const set = mount(() => library.createSet(["a", "b", "c"]));
        const result = set().symmetricDifference(new Set(["b", "c", "d"]));
        flush();
        expect([...result]).toEqual(["a", "d"]);
        expect(Object.hasOwn(result, "add")).toBe(false);
        expect([...set()]).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createSet.algebra.set-like",
      says: "union, intersection, difference and symmetricDifference take an object with size, has and keys, such as a Map",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const set = mount(() => library.createSet(["a", "b"]));
        const other = new Map([
          ["b", 1],
          ["c", 2],
        ]);
        expect([
          [...set().union(other)],
          [...set().intersection(other)],
          [...set().difference(other)],
          [...set().symmetricDifference(other)],
        ]).toEqual([["a", "b", "c"], ["b"], ["a"], ["a", "c"]]);
      },
    },
    {
      id: "createSet.server.initial-value",
      says: "shows the initial members on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const set = library.createSet(["a"]);
            shown.push(...set());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual(["a"]);
      },
    },
  ],
};

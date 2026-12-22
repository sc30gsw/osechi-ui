import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createListStateSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createListState.initial.value",
      says: "starts with the given list, with what a function returns, called once, or empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const [given] = mount(() => library.createListState([1, 2]));
        const [lazy] = mount(() =>
          library.createListState(() => {
            calls.push("called");
            return [3];
          }),
        );
        const [empty] = mount(() => library.createListState());
        flush();
        expect([given(), lazy(), empty(), calls]).toEqual([[1, 2], [3], [], ["called"]]);
      },
    },
    {
      id: "createListState.set-state.value-or-updater",
      says: "setState replaces the list with a list or with what an updater returns for the current one",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState([1, 2]));
        handlers.setState([3]);
        flush();
        expect(list()).toEqual([3]);
        handlers.setState((current) => [0, ...current, 4]);
        flush();
        expect(list()).toEqual([0, 3, 4]);
      },
    },
    {
      id: "createListState.append.at-the-end",
      says: "append adds one or several items at the end, in order",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a"]));
        handlers.append("b");
        flush();
        expect(list()).toEqual(["a", "b"]);
        handlers.append("c", "d");
        flush();
        expect(list()).toEqual(["a", "b", "c", "d"]);
      },
    },
    {
      id: "createListState.prepend.at-the-start",
      says: "prepend adds one or several items at the start, in order",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["d"]));
        handlers.prepend("c");
        flush();
        expect(list()).toEqual(["c", "d"]);
        handlers.prepend("a", "b");
        flush();
        expect(list()).toEqual(["a", "b", "c", "d"]);
      },
    },
    {
      id: "createListState.insert.at-the-index",
      says: "insert adds one or several items before an index, at the start, in the middle and at the end",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["b", "e"]));
        handlers.insert(0, "a");
        flush();
        expect(list()).toEqual(["a", "b", "e"]);
        handlers.insert(2, "c", "d");
        flush();
        expect(list()).toEqual(["a", "b", "c", "d", "e"]);
        handlers.insert(5, "f");
        flush();
        expect(list()).toEqual(["a", "b", "c", "d", "e", "f"]);
      },
    },
    {
      id: "createListState.remove.counted-before-the-removal",
      says: "remove drops the items at one or several indices, counted before the removal",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b", "c", "d"]));
        handlers.remove(1);
        flush();
        expect(list()).toEqual(["a", "c", "d"]);
        handlers.remove(0, 1);
        flush();
        expect(list()).toEqual(["d"]);
      },
    },
    {
      id: "createListState.pop.last-item",
      says: "pop removes the last item and leaves an empty list empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b"]));
        handlers.pop();
        flush();
        expect(list()).toEqual(["a"]);
        handlers.pop();
        flush();
        expect(list()).toEqual([]);
        handlers.pop();
        flush();
        expect(list()).toEqual([]);
      },
    },
    {
      id: "createListState.shift.first-item",
      says: "shift removes the first item and leaves an empty list empty",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b"]));
        handlers.shift();
        flush();
        expect(list()).toEqual(["b"]);
        handlers.shift();
        flush();
        expect(list()).toEqual([]);
        handlers.shift();
        flush();
        expect(list()).toEqual([]);
      },
    },
    {
      id: "createListState.apply.every-item",
      says: "apply replaces every item with what the function returns, called with the item and its index and nothing else",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, { apply }] = mount(() => library.createListState([10, 20, 30]));
        apply((...given: unknown[]) => Number(given[0]) + Number(given[1]) + given.length);
        flush();
        expect(list()).toEqual([12, 23, 34]);
      },
    },
    {
      id: "createListState.apply-where.matching-items",
      says: "applyWhere replaces only the items its condition accepts, by item or by index",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, { applyWhere }] = mount(() => library.createListState([1, 2, 3, 4]));
        applyWhere(
          (item) => item > 3,
          (item, index) => item * 10 + index,
        );
        applyWhere(
          (_item, index) => index === 0,
          () => 0,
        );
        flush();
        expect(list()).toEqual([0, 2, 3, 43]);
      },
    },
    {
      id: "createListState.filter.keeps-matching-items",
      says: "filter keeps the items its function accepts, by item or by index",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState([1, 2, 3, 4]));
        handlers.filter((item) => item !== 2);
        flush();
        expect(list()).toEqual([1, 3, 4]);
        handlers.filter((_item, index) => index > 0);
        flush();
        expect(list()).toEqual([3, 4]);
      },
    },
    {
      id: "createListState.reorder.moves-one-item",
      says: "reorder moves the item at from so that it ends at to, in both directions",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b", "c"]));
        handlers.reorder({ from: 0, to: 2 });
        flush();
        expect(list()).toEqual(["b", "c", "a"]);
        handlers.reorder({ from: 2, to: 0 });
        flush();
        expect(list()).toEqual(["a", "b", "c"]);
      },
    },
    {
      id: "createListState.swap.exchanges-two-items",
      says: "swap exchanges the items at from and to and moves no other",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b", "c"]));
        handlers.swap({ from: 0, to: 2 });
        flush();
        expect(list()).toEqual(["c", "b", "a"]);
      },
    },
    {
      id: "createListState.move.outside-the-list",
      says: "reorder and swap change nothing when they name an index that holds no item",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b", "c"]));
        const moves = [
          { from: 9, to: 0 },
          { from: -1, to: 0 },
          { from: 0, to: 3 },
          { from: 0, to: -1 },
        ];
        for (const move of moves) {
          for (const command of [handlers.reorder, handlers.swap]) {
            command(move);
            flush();
            expect(list()).toEqual(["a", "b", "c"]);
          }
        }
      },
    },
    {
      id: "createListState.set-item.replaces-one-item",
      says: "setItem replaces the item at an index and no other",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState(["a", "b", "c"]));
        handlers.setItem(1, "x");
        flush();
        expect(list()).toEqual(["a", "x", "c"]);
      },
    },
    {
      id: "createListState.set-item.past-the-end",
      says: "setItem past the end leaves the indices between empty, and a later write to one of them lands",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, handlers] = mount(() => library.createListState([1]));
        handlers.setItem(2, 3);
        flush();
        expect(list()).toEqual([1, undefined, 3]);
        handlers.setItem(1, 2);
        flush();
        expect(list()).toEqual([1, 2, 3]);
      },
    },
    {
      id: "createListState.pop-shift.fill-empty-indices",
      says: "pop and shift fill the empty indices that stay with undefined, so a later apply visits them",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const visitedAfter = (command: "pop" | "shift") => {
          const [, handlers] = mount(() => library.createListState([1]));
          handlers.setItem(3, 4);
          handlers[command]();
          flush();
          const visited: (number | undefined)[] = [];
          handlers.apply((item) => {
            visited.push(item);
            return item;
          });
          return visited;
        };
        expect(visitedAfter("pop")).toEqual([1, undefined, undefined]);
        expect(visitedAfter("shift")).toEqual([undefined, undefined, 4]);
      },
    },
    {
      id: "createListState.remove-filter.drop-empty-indices",
      says: "remove and filter drop the empty indices that setItem past the end left, since they hold no item",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const leftBy = (command: "remove" | "filter") => {
          const [list, handlers] = mount(() => library.createListState([1]));
          handlers.setItem(2, 3);
          if (command === "remove") handlers.remove(0);
          else handlers.filter(() => true);
          flush();
          return list();
        };
        expect([leftBy("remove"), leftBy("filter")]).toEqual([[3], [1, 3]]);
      },
    },
    {
      id: "createListState.set-state.copies-the-list",
      says: "setState hands its updater a copy and keeps a copy of the list it is given",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, { setState }] = mount(() => library.createListState([1]));
        const before = list();
        setState((current) => {
          current.push(2);
          return current;
        });
        flush();
        expect([before, list()]).toEqual([[1], [1, 2]]);
        const given = [3];
        setState(given);
        flush();
        given.push(4);
        expect(list()).toEqual([3]);
      },
    },
    {
      id: "createListState.set-item-prop.copies-the-object",
      says: "setItemProp sets one key on a copy of the object at an index and leaves the object as it was",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const first = { id: 1, label: "one" };
        const second = { id: 2, label: "two" };
        const [list, { setItemProp }] = mount(() => library.createListState([first, second]));
        setItemProp(0, "label", "uno");
        flush();
        expect(list()).toEqual([{ id: 1, label: "uno" }, second]);
        expect(list()[1]).toBe(second);
        expect(first).toEqual({ id: 1, label: "one" });
      },
    },
    {
      id: "createListState.request.staged-in-one-tick",
      says: "each command decides on the list the commands before it in the same tick left",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, { append, reorder, pop }] = mount(() => library.createListState(["a"]));
        append("b");
        append("c");
        reorder({ from: 0, to: 2 });
        pop();
        flush();
        expect(list()).toEqual(["b", "c"]);
      },
    },
    {
      id: "createListState.request.unchanged-writes-nothing",
      says: "a tick that leaves every item where it was keeps the same list",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [list, { append, pop, filter, setState }] = mount(() =>
          library.createListState(["a", "b"]),
        );
        const before = list();
        append();
        filter(() => true);
        setState((current) => [...current]);
        append("c");
        pop();
        flush();
        expect(list()).toBe(before);
      },
    },
    {
      id: "createListState.request.returns-nothing",
      says: "no command returns a value",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [, handlers] = mount(() => library.createListState([{ id: 1 }, { id: 2 }]));
        const item = { id: 3 };
        expect([
          handlers.setState([item, item]),
          handlers.append(item),
          handlers.prepend(item),
          handlers.insert(1, item),
          handlers.pop(),
          handlers.shift(),
          handlers.apply(() => item),
          handlers.applyWhere(
            () => true,
            () => item,
          ),
          handlers.remove(0),
          handlers.reorder({ from: 0, to: 0 }),
          handlers.swap({ from: 0, to: 0 }),
          handlers.setItem(0, item),
          handlers.setItemProp(0, "id", 4),
          handlers.filter(() => false),
        ]).toEqual(Array.from({ length: 14 }, () => undefined));
      },
    },
    {
      id: "createListState.server.initial-value",
      says: "shows the initial list on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [list] = library.createListState(["a"]);
            shown.push(list());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual([["a"]]);
      },
    },
  ],
};

import * as fc from "fast-check";
import { createSignal, createStore } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createSelection, type SelectionOptions, type SelectionReturn } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function selectionOf(options: SelectionOptions<string>) {
  return mount(() => {
    const [selection, handlers] = createSelection(options);
    return { selection, handlers, seen: watch(selection) };
  });
}

const abc = ["a", "b", "c"];

test("it starts with defaultSelection, read once and each item once, or with nothing", () => {
  const [defaultSelection, setDefaultSelection] = createSignal<string[]>(["b", "b", "a"]);
  const given = selectionOf({ data: abc, defaultSelection });
  const empty = selectionOf({ data: abc });

  setDefaultSelection([]);
  flush();
  expect([given.selection(), empty.selection()]).toEqual([["b", "a"], []]);
});

test("select, deselect, toggle, setSelection and resetSelection each decide on what the ones before them left", () => {
  const { selection, handlers } = selectionOf({ data: abc });

  handlers.select("c");
  handlers.select("a");
  handlers.toggle("c");
  handlers.toggle("b");
  flush();
  expect(selection()).toEqual(["a", "b"]);
  handlers.deselect("a");
  handlers.toggle("z");
  flush();
  expect(selection()).toEqual(["b", "z"]);
  handlers.setSelection(["c", "c", "a"]);
  flush();
  expect(selection()).toEqual(["c", "a"]);
  handlers.resetSelection();
  flush();
  expect(selection()).toEqual([]);
});

test("a request that changes nothing keeps the same array", () => {
  const { handlers, seen } = selectionOf({ data: abc, defaultSelection: ["a"] });

  handlers.select("a");
  handlers.deselect("b");
  handlers.setSelection(["a"]);
  handlers.toggle("b");
  handlers.toggle("b");
  flush();
  expect(seen).toEqual([["a"]]);
});

test("isAllSelected and isSomeSelected look only at data, and follow the selection, a new data array and an item pushed to a store", () => {
  const [rows, setRows] = createStore({ ids: ["a"] });
  const { handlers, verdicts } = mount(() => {
    const [, created] = createSelection({ data: () => rows.ids, defaultSelection: ["z"] });
    return {
      handlers: created,
      verdicts: watch(() => `${created.isAllSelected()} ${created.isSomeSelected()}`),
    };
  });

  handlers.select("a");
  flush();
  setRows((draft) => {
    draft.ids.push("b");
  });
  flush();
  setRows((draft) => {
    draft.ids = [];
  });
  flush();
  expect(verdicts).toEqual(["false false", "true true", "false true", "false false"]);
});

test("with resetSelectionOnDataChange a new data array clears the selection and what is requested with it, and going back to an old array does not bring it back", () => {
  const [data, setData] = createSignal(abc);
  const { selection, handlers } = selectionOf({
    data,
    defaultSelection: ["a"],
    resetSelectionOnDataChange: true,
  });

  setData(["a", "b"]);
  handlers.select("b");
  flush();
  expect(selection()).toEqual([]);
  handlers.toggle("a");
  flush();
  expect(selection()).toEqual(["a"]);
  setData(abc);
  flush();
  expect(selection()).toEqual([]);
});

test("without it the selection outlives a new data array, and turning it on clears the selection", () => {
  const [data, setData] = createSignal(abc);
  const [resets, setResets] = createSignal<boolean | undefined>(undefined);
  const { selection, handlers } = selectionOf({
    data,
    defaultSelection: ["a", "c"],
    resetSelectionOnDataChange: resets,
  });

  setData(["a"]);
  flush();
  expect(selection()).toEqual(["a", "c"]);
  setResets(true);
  flush();
  expect(selection()).toEqual([]);
  handlers.select("a");
  setResets(false);
  flush();
  expect(selection()).toEqual(["a"]);
});

type State = { items: string[]; data: number; resets: boolean };
type Model = Tick<State>;
type Real = {
  selection: SelectionReturn<string>;
  setData: (list: number) => void;
  setResets: (resets: boolean) => void;
};

const lists = [["a", "b"], ["b", "c"], []] as const;
const item = fc.constantFrom("a", "b", "c");

const request = (label: string, run: (real: Real) => void, after: (staged: string[]) => string[]) =>
  command<Model, Real>(label, (model, real) => {
    run(real);
    model.staged = { ...model.staged, items: after(model.staged.items) };
  });

const without = (items: string[], gone: string) => items.filter((kept) => kept !== gone);
const withItem = (items: string[], added: string) => [...without(items, added), added];

const commands = [
  item.map((value) =>
    request(
      `select(${value})`,
      ({ selection: [, handlers] }) => handlers.select(value),
      (items) => (items.includes(value) ? items : withItem(items, value)),
    ),
  ),
  item.map((value) =>
    request(
      `deselect(${value})`,
      ({ selection: [, handlers] }) => handlers.deselect(value),
      (items) => without(items, value),
    ),
  ),
  item.map((value) =>
    request(
      `toggle(${value})`,
      ({ selection: [, handlers] }) => handlers.toggle(value),
      (items) => (items.includes(value) ? without(items, value) : withItem(items, value)),
    ),
  ),
  fc.uniqueArray(item, { maxLength: 3 }).map((values) =>
    request(
      `setSelection(${values.join()})`,
      ({ selection: [, handlers] }) => handlers.setSelection(values),
      () => values,
    ),
  ),
  fc.constant(
    request(
      "resetSelection",
      ({ selection: [, handlers] }) => handlers.resetSelection(),
      () => [],
    ),
  ),
  fc.nat(2).map((list) =>
    command<Model, Real>(`data becomes list ${list}`, (model, real) => {
      real.setData(list);
      model.staged = { ...model.staged, data: list };
    }),
  ),
  fc.boolean().map((resets) =>
    command<Model, Real>(`resetSelectionOnDataChange becomes ${resets}`, (model, real) => {
      real.setResets(resets);
      model.staged = { ...model.staged, resets };
    }),
  ),
  fc.constant({
    check: () => true,
    toString: () => "flush",
    run: (model: Model, real: Real) => {
      const { staged, committed } = model;
      const changed = staged.data !== committed.data || staged.resets !== committed.resets;
      if (staged.resets && changed) model.staged = { ...staged, items: [] };
      flushCommand<Model, Real>((after, { selection: [selection, handlers] }) => {
        const { items, data } = after.committed;
        const held: boolean[] = lists[data].map((value) => items.includes(value));
        expect(selection(), "the selection after the flush").toEqual(items);
        expect(handlers.isAllSelected()).toBe(held.length > 0 && !held.includes(false));
        expect(handlers.isSomeSelected()).toBe(held.includes(true));
      }).run(model, real);
    },
  }),
];

test("for every generated sequence of requests, data changes, option changes and flushes, it agrees with a model of the selected items", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.uniqueArray(item, { maxLength: 3 }),
      fc.boolean(),
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (defaultSelection, startResets, sequence) => {
        const [list, setData] = createSignal(0);
        const [resets, setResets] = createSignal(startResets);
        const selection = mount(() =>
          createSelection<string>({
            data: () => lists[list()],
            defaultSelection,
            resetSelectionOnDataChange: resets,
          }),
        );
        const first = { items: defaultSelection, data: 0, resets: startResets };
        const model: Model = { staged: first, committed: first };
        fc.modelRun(() => ({ model, real: { selection, setData, setResets } }), sequence);
        unmount();
      },
    ),
  );
});

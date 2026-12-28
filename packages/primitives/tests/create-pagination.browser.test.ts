import * as fc from "fast-check";
import { createSignal } from "solid-js";
import { expect, expectTypeOf, test } from "vite-plus/test";
import {
  createPagination,
  type PaginationItem,
  type PaginationOptions,
  type PaginationReturn,
} from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function pages(options: PaginationOptions) {
  const calls: number[] = [];
  const pagination = mount(() =>
    createPagination({ onChange: (page) => calls.push(page), ...options }),
  );
  return { ...pagination, calls };
}

test("it gives its own page back once page reads undefined", () => {
  const [page, setPage] = createSignal<number | undefined>(7);
  const { active } = pages({ total: 20, page });

  setPage(undefined);
  flush();
  expect(active()).toBe(1);
});

test("boundaries and startValue are live, and leave the active page where it is", () => {
  const [boundaries, setBoundaries] = createSignal(1);
  const [startValue, setStartValue] = createSignal(1);
  const { active, range } = pages({
    total: 30,
    siblings: 2,
    boundaries,
    startValue,
    initialPage: 5,
  });

  setBoundaries(0);
  setStartValue(3);
  flush();
  expect([active(), range()]).toEqual([5, [3, 4, 5, 6, 7, 8, "dots"]]);
});

test("a request that shows the same row keeps the same array", () => {
  const { range, next, seen } = mount(() => {
    const created = createPagination({ total: 10 });
    return { ...created, seen: watch(created.range) };
  });

  next();
  flush();
  expect(seen).toEqual([range()]);
});

test("range holds numbers and dots, and page takes an accessor", () => {
  expectTypeOf<PaginationReturn["range"]>().returns.toEqualTypeOf<PaginationItem[]>();
  expectTypeOf<{ total: number; page: number }>().not.toExtend<PaginationOptions>();
});

type Pages = { outside: number | undefined; inside: number };
type Model = Tick<Pages> & { requestThisTick: number | undefined; calls: number[] };
type Real = {
  pagination: PaginationReturn;
  setOutside: (page: number | undefined) => void;
  calls: number[];
};

const total = 6;
const outside = fc.option(fc.integer({ min: 1, max: total }), { nil: undefined });
const move = (
  label: string,
  run: (pagination: PaginationReturn) => void,
  to: (staged: number) => number,
) =>
  command<Model, Real>(label, (model, real) => {
    run(real.pagination);
    const { committed } = model;
    const staged = committed.outside
      ? (model.requestThisTick ?? committed.outside)
      : model.staged.inside;
    const next = Math.min(Math.max(to(staged), 1), total);
    const repeats = committed.outside ? model.requestThisTick === next : staged === next;
    if (!repeats) {
      model.calls.push(next);
      if (committed.outside) model.requestThisTick = next;
      else model.staged = { ...model.staged, inside: next };
    }
    expect(real.calls, "the onChange calls").toEqual(model.calls);
  });

const commands = [
  fc.integer({ min: -1, max: total + 2 }).map((page) =>
    move(
      `setPage(${page})`,
      (pagination) => pagination.setPage(page),
      () => page,
    ),
  ),
  fc.constantFrom(
    move(
      "next",
      ({ next }) => next(),
      (page) => page + 1,
    ),
    move(
      "previous",
      ({ previous }) => previous(),
      (page) => page - 1,
    ),
    move(
      "first",
      ({ first }) => first(),
      () => 1,
    ),
    move(
      "last",
      ({ last }) => last(),
      () => total,
    ),
  ),
  outside.map((page) =>
    command<Model, Real>(`the consumer sets page to ${String(page)}`, (model, real) => {
      real.setOutside(page);
      model.staged = { ...model.staged, outside: page };
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      model.requestThisTick = undefined;
      expect(real.pagination.active(), "the page after the flush").toBe(
        model.committed.outside ?? model.committed.inside,
      );
    }),
  ),
];

test("for every generated sequence of moves, consumer writes and flushes, it agrees with a model of the two pages", async (context) => {
  await assertProperty(
    context,
    fc.property(
      outside,
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (start, sequence) => {
        const [page, setOutside] = createSignal(start);
        const { calls, ...pagination } = pages({ total, page });
        const first = { outside: start, inside: 1 };
        const model: Model = {
          staged: first,
          committed: first,
          requestThisTick: undefined,
          calls: [],
        };
        fc.modelRun(() => ({ model, real: { pagination, setOutside, calls } }), sequence);
        unmount();
      },
    ),
  );
});

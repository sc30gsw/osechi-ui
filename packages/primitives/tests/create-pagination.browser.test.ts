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

test("it starts at the first page, or at initialPage read once, and shows the pages around it", () => {
  const [initialPage, setInitialPage] = createSignal(7);
  const plain = pages({ total: 10 });
  const given = pages({ total: 20, siblings: 2, boundaries: 2, initialPage });

  setInitialPage(1);
  flush();
  expect([plain.active(), plain.range()]).toEqual([1, [1, 2, 3, 4, 5, "dots", 10]]);
  expect(given.active()).toBe(7);
  expect(given.range()).toEqual([1, 2, "dots", 5, 6, 7, 8, 9, "dots", 19, 20]);
});

test("setPage stops at the ends, next and previous move by one, and first and last go to the ends", () => {
  const { active, calls, ...moves } = pages({ total: 15, startValue: 5 });
  const seen = [
    () => moves.setPage(10),
    moves.next,
    moves.previous,
    moves.last,
    moves.next,
    moves.first,
    moves.previous,
    () => moves.setPage(99),
    () => moves.setPage(3),
  ].map((move) => {
    move();
    flush();
    return active();
  });

  expect(seen).toEqual([10, 11, 10, 15, 15, 5, 5, 15, 5]);
  expect(calls).toEqual([10, 11, 10, 15, 5, 15, 5]);
});

test("two moves in one tick move two pages, controlled or not", () => {
  const [page, setPage] = createSignal<number | undefined>(undefined);
  const { active, next, calls } = pages({ total: 10, page });

  next();
  next();
  flush();
  expect([active(), calls]).toEqual([3, [2, 3]]);
  setPage(5);
  flush();
  next();
  next();
  flush();
  expect([active(), calls]).toEqual([5, [2, 3, 6, 7]]);
});

test("controlled, it shows page, leaves each request to onChange, and gives its own page back once page reads undefined", () => {
  const [page, setPage] = createSignal<number | undefined>(7);
  const { active, next, last, calls } = pages({ total: 20, siblings: 2, boundaries: 2, page });

  next();
  flush();
  last();
  flush();
  expect([active(), calls]).toEqual([7, [8, 20]]);
  setPage(undefined);
  flush();
  expect(active()).toBe(1);
});

test("total, siblings, boundaries and startValue are live, and leave the active page where it is", () => {
  const [total, setTotal] = createSignal(10);
  const [siblings, setSiblings] = createSignal<number | undefined>(undefined);
  const [boundaries, setBoundaries] = createSignal(1);
  const [startValue, setStartValue] = createSignal(1);
  const { active, range, next, calls } = pages({
    total,
    siblings,
    boundaries,
    startValue,
    initialPage: 9,
  });

  setTotal(5);
  flush();
  expect([active(), range(), calls]).toEqual([9, [1, 2, 3, 4, 5], []]);
  next();
  flush();
  expect([active(), calls]).toEqual([5, [5]]);
  setTotal(30);
  setSiblings(2);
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

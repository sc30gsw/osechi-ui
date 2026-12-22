import * as fc from "fast-check";
import { createSignal, type Setter } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createQueue, type QueueReturn } from "#/src/index.ts";
import { flush, mount, unmount, watch } from "#/tests/support/browser-harness.ts";
import { command, flushCommand, type Tick } from "#/tests/support/model.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

function lists<T>(queue: QueueReturn<T>): [T[], T[]] {
  return [queue.state(), queue.queue()];
}

test("the initial values are split by the limit", () => {
  const queue = mount(() => createQueue({ initialValues: [1, 2, 3, 4], limit: 2 }));
  const empty = mount(() => createQueue<number>({ limit: 2 }));

  expect(lists(queue)).toEqual([
    [1, 2],
    [3, 4],
  ]);
  expect(lists(empty)).toEqual([[], []]);
});

test("add appends after every item and splits again", () => {
  const queue = mount(() => createQueue({ initialValues: [1], limit: 2 }));

  queue.add(2, 3, 4);
  flush();
  expect(lists(queue)).toEqual([
    [1, 2],
    [3, 4],
  ]);
});

test("update receives state then queue, and its result is split again", () => {
  const queue = mount(() => createQueue({ initialValues: [1, 2, 3, 4], limit: 2 }));
  const received: number[][] = [];

  queue.update((items) => {
    received.push(items);
    return items.filter((item) => item !== 1);
  });
  flush();
  expect(received).toEqual([[1, 2, 3, 4]]);
  expect(lists(queue)).toEqual([[2, 3], [4]]);
  queue.update((items) => [0, ...items]);
  flush();
  expect(lists(queue)).toEqual([
    [0, 2],
    [3, 4],
  ]);
});

test("cleanQueue empties the queue and leaves state as it is", () => {
  const queue = mount(() => createQueue({ initialValues: [1, 2, 3], limit: 1 }));

  queue.cleanQueue();
  flush();
  expect(lists(queue)).toEqual([[1], []]);
});

test("a new limit splits the items again with no command, and an item cleanQueue dropped stays gone", () => {
  const [limit, setLimit] = createSignal(1);
  const queue = mount(() => createQueue({ initialValues: [1, 2, 3], limit }));

  setLimit(2);
  flush();
  expect(lists(queue)).toEqual([[1, 2], [3]]);
  queue.cleanQueue();
  flush();
  setLimit(3);
  flush();
  expect(lists(queue)).toEqual([[1, 2], []]);
});

test("no command returns a value", () => {
  const queue = mount(() => createQueue({ initialValues: [1], limit: 1 }));

  expect([queue.add(2), queue.update(() => [3, 4]), queue.cleanQueue()]).toEqual([
    undefined,
    undefined,
    undefined,
  ]);
});

test("each request decides on the value staged by the requests before it in the same tick, and one that leaves every item where it was writes nothing", () => {
  const { queue, seenState, seenQueue } = mount(() => {
    const queue = createQueue<number>({ initialValues: [1], limit: 2 });
    return { queue, seenState: watch(queue.state), seenQueue: watch(queue.queue) };
  });

  queue.add(2);
  queue.add(3);
  flush();
  queue.add();
  queue.update((items) => [...items]);
  flush();
  queue.add(4);
  flush();
  expect(seenState).toEqual([[1], [1, 2]]);
  expect(seenQueue).toEqual([[], [3], [3, 4]]);
});

type Split = { items: number[]; limit: number };
type Model = Tick<Split> & { shownState: number[][]; shownQueue: number[][] };
type Real = {
  queue: QueueReturn<number>;
  setLimit: Setter<number>;
  seenState: number[][];
  seenQueue: number[][];
};

const item = fc.integer({ min: 0, max: 5 });
const limits = fc.integer({ min: 0, max: 4 });

function splitOf({ items, limit }: Split): [number[], number[]] {
  return [items.slice(0, limit), items.slice(limit)];
}

function edit(model: Model, items: number[]): void {
  model.staged = { ...model.staged, items };
}

function showIfChanged(shown: number[][], next: number[]): void {
  if (JSON.stringify(shown[shown.length - 1]) !== JSON.stringify(next)) shown.push(next);
}

const commands = [
  fc.array(item, { maxLength: 3 }).map((items) =>
    command<Model, Real>(`add(${items.join(", ")})`, (model, real) => {
      real.queue.add(...items);
      edit(model, [...model.staged.items, ...items]);
    }),
  ),
  item.map((removed) =>
    command<Model, Real>(`update(every item but ${removed})`, (model, real) => {
      real.queue.update((items) => items.filter((kept) => kept !== removed));
      edit(
        model,
        model.staged.items.filter((kept) => kept !== removed),
      );
    }),
  ),
  item.map((first) =>
    command<Model, Real>(`update(${first} first)`, (model, real) => {
      real.queue.update((items) => [first, ...items]);
      edit(model, [first, ...model.staged.items]);
    }),
  ),
  fc.constant(
    command<Model, Real>("cleanQueue()", (model, real) => {
      real.queue.cleanQueue();
      edit(model, model.staged.items.slice(0, model.committed.limit));
    }),
  ),
  limits.map((limit) =>
    command<Model, Real>(`the consumer sets limit to ${limit}`, (model, real) => {
      real.setLimit(limit);
      model.staged = { ...model.staged, limit };
    }),
  ),
  fc.constant(
    flushCommand<Model, Real>((model, real) => {
      const [state, queue] = splitOf(model.committed);
      showIfChanged(model.shownState, state);
      showIfChanged(model.shownQueue, queue);
      expect(lists(real.queue), "state and queue after the flush").toEqual([state, queue]);
      expect(real.seenState, "every state the accessor showed").toEqual(model.shownState);
      expect(real.seenQueue, "every queue the accessor showed").toEqual(model.shownQueue);
    }),
  ),
];

test("for every generated sequence of commands, limit changes and flushes, it agrees with a model of the items and the limit and shows a list only when its items change", async (context) => {
  await assertProperty(
    context,
    fc.property(
      fc.array(item, { maxLength: 5 }),
      limits,
      fc.commands(commands, { maxCommands: 30, size: "medium" }),
      (initialValues, start, sequence) => {
        const [limit, setLimit] = createSignal(start);
        const { queue, seenState, seenQueue } = mount(() => {
          const queue = createQueue({ initialValues, limit });
          return { queue, seenState: watch(queue.state), seenQueue: watch(queue.queue) };
        });
        const first = { items: initialValues, limit: start };
        const [state, waiting] = splitOf(first);
        const model: Model = {
          staged: first,
          committed: first,
          shownState: [state],
          shownQueue: [waiting],
        };
        fc.modelRun(() => ({ model, real: { queue, setLimit, seenState, seenQueue } }), sequence);
        unmount();
      },
    ),
  );
});

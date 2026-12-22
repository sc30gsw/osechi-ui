import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createQueueSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createQueue.initial.below-the-limit",
      says: "holds every initial value in state while they are no more than the limit",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1], limit: 2 }));
        expect([queue.state(), queue.queue()]).toEqual([[1], []]);
      },
    },
    {
      id: "createQueue.initial.past-the-limit",
      says: "holds the first initial values in state and the others in queue, in order",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const queue = mount(() =>
          library.createQueue({ initialValues: [1, 2, 3, 4, 5], limit: 2 }),
        );
        expect([queue.state(), queue.queue()]).toEqual([
          [1, 2],
          [3, 4, 5],
        ]);
      },
    },
    {
      id: "createQueue.initial.empty",
      says: "starts empty with no initial values",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const queue = mount(() => library.createQueue({ limit: 2 }));
        expect([queue.state(), queue.queue()]).toEqual([[], []]);
      },
    },
    {
      id: "createQueue.add.below-the-limit",
      says: "add puts an item in state while state has room",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1], limit: 2 }));
        queue.add(2);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([[1, 2], []]);
      },
    },
    {
      id: "createQueue.add.past-the-limit",
      says: "add puts the items state has no room for in queue, in order",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1, 2], limit: 2 }));
        queue.add(3, 4, 5);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([
          [1, 2],
          [3, 4, 5],
        ]);
      },
    },
    {
      id: "createQueue.update.every-item",
      says: "update runs on the items of state and then of queue, and the queued ones move up",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() =>
          library.createQueue({ initialValues: [1, 2, 3, 4, 5, 6, 7, 8], limit: 3 }),
        );
        queue.update((items) => items.filter((item) => item % 2 === 1));
        flush();
        expect([queue.state(), queue.queue()]).toEqual([[1, 3, 5], [7]]);
        queue.update((items) => items.slice(0, 2));
        flush();
        expect([queue.state(), queue.queue()]).toEqual([[1, 3], []]);
      },
    },
    {
      id: "createQueue.update.more-than-the-limit",
      says: "update puts the items past the limit in queue",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue<number>({ limit: 3 }));
        queue.update(() => [1, 2, 3, 4, 5]);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([
          [1, 2, 3],
          [4, 5],
        ]);
      },
    },
    {
      id: "createQueue.update.works-on-a-copy",
      says: "an update that changes the array it is given and returns it lands, and the lists shown before stay as they were",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1, 2], limit: 1 }));
        const before = [queue.state(), queue.queue()];
        queue.update((items) => {
          items.push(3);
          return items;
        });
        flush();
        expect(before).toEqual([[1], [2]]);
        expect([queue.state(), queue.queue()]).toEqual([[1], [2, 3]]);
      },
    },
    {
      id: "createQueue.clean-queue.drops-the-waiting",
      says: "cleanQueue drops the items in queue and keeps the ones in state",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1, 2, 3, 4], limit: 2 }));
        queue.cleanQueue();
        flush();
        expect([queue.state(), queue.queue()]).toEqual([[1, 2], []]);
      },
    },
    {
      id: "createQueue.limit.splits-again",
      says: "a new limit moves items between state and queue at once, with no command, and brings back no item cleanQueue dropped",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [limit, setLimit] = createSignal(3);
        const queue = mount(() =>
          library.createQueue({ initialValues: ["a", "b", "c", "d"], limit }),
        );
        setLimit(1);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([["a"], ["b", "c", "d"]]);
        setLimit(2);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([
          ["a", "b"],
          ["c", "d"],
        ]);
        queue.cleanQueue();
        flush();
        setLimit(4);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([["a", "b"], []]);
      },
    },
    {
      id: "createQueue.request.staged-in-one-tick",
      says: "each command decides on the items the commands before it in the same tick left",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1], limit: 1 }));
        queue.add(2);
        queue.cleanQueue();
        queue.add(3);
        queue.update((items) => [0, ...items]);
        flush();
        expect([queue.state(), queue.queue()]).toEqual([[0], [1, 3]]);
      },
    },
    {
      id: "createQueue.request.returns-nothing",
      says: "no command returns a value",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const queue = mount(() => library.createQueue({ initialValues: [1], limit: 1 }));
        expect([queue.add(2), queue.update(() => [3, 4]), queue.cleanQueue()]).toEqual([
          undefined,
          undefined,
          undefined,
        ]);
      },
    },
    {
      id: "createQueue.server.initial-value",
      says: "shows the initial values split by the limit on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const { state, queue } = library.createQueue({ initialValues: [1, 2], limit: 1 });
            shown.push(state(), queue());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual([[1], [2]]);
      },
    },
  ],
};

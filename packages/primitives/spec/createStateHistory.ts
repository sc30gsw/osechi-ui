import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createStateHistorySpec: PrimitiveSpec = {
  entries: [
    {
      id: "createStateHistory.initial.value",
      says: "starts at the given value, the one entry of the history",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const [value, , { history, current }] = mount(() => library.createStateHistory(1));
        expect([value(), history(), current()]).toEqual([1, [1], 0]);
      },
    },
    {
      id: "createStateHistory.set.appends",
      says: "set adds an entry after the current one and makes it current, a repeated value included",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        expect([value(), history(), current()]).toEqual([2, [1, 2], 1]);
        handlers.set(2);
        flush();
        expect([value(), history(), current()]).toEqual([2, [1, 2, 2], 2]);
      },
    },
    {
      id: "createStateHistory.set.drops-the-forward-entries",
      says: "set after a move back drops every entry after the current one",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        handlers.set(3);
        flush();
        handlers.set(4);
        flush();
        handlers.back(2);
        flush();
        handlers.set(5);
        flush();
        expect([value(), history(), current()]).toEqual([5, [1, 2, 5], 2]);
      },
    },
    {
      id: "createStateHistory.move.back-and-forward",
      says: "back and forward move the current entry one step, or the given number, and keep the history",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        handlers.set(3);
        flush();
        handlers.set(4);
        flush();
        handlers.back();
        flush();
        expect([value(), history(), current()]).toEqual([3, [1, 2, 3, 4], 2]);
        handlers.back(2);
        flush();
        expect([value(), history(), current()]).toEqual([1, [1, 2, 3, 4], 0]);
        handlers.forward();
        flush();
        expect([value(), history(), current()]).toEqual([2, [1, 2, 3, 4], 1]);
        handlers.forward(2);
        flush();
        expect([value(), history(), current()]).toEqual([4, [1, 2, 3, 4], 3]);
      },
    },
    {
      id: "createStateHistory.move.stops-at-the-ends",
      says: "back stops at the first entry and forward at the last",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        handlers.forward();
        flush();
        expect([value(), history(), current()]).toEqual([2, [1, 2], 1]);
        handlers.back(9);
        flush();
        expect([value(), history(), current()]).toEqual([1, [1, 2], 0]);
        handlers.back();
        flush();
        expect([value(), history(), current()]).toEqual([1, [1, 2], 0]);
        handlers.forward(9);
        flush();
        expect([value(), history(), current()]).toEqual([2, [1, 2], 1]);
      },
    },
    {
      id: "createStateHistory.move.negative-steps",
      says: "a negative number of steps moves the other way and stops at the same ends",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        handlers.set(3);
        flush();
        handlers.set(4);
        flush();
        handlers.back(2);
        flush();
        handlers.back(-1);
        flush();
        expect([value(), history(), current()]).toEqual([3, [1, 2, 3, 4], 2]);
        handlers.back(-9);
        flush();
        expect([value(), history(), current()]).toEqual([4, [1, 2, 3, 4], 3]);
        handlers.forward(-9);
        flush();
        expect([value(), history(), current()]).toEqual([1, [1, 2, 3, 4], 0]);
      },
    },
    {
      id: "createStateHistory.move.no-entry",
      says: "a move that lands on no entry, such as half a step, changes nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        for (const move of [() => handlers.back(0.5), () => handlers.forward(Number.NaN)]) {
          move();
          flush();
          expect([value(), history(), current()]).toEqual([2, [1, 2], 1]);
        }
      },
    },
    {
      id: "createStateHistory.reset.one-entry",
      says: "reset returns to one entry, the initial value",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, handlers, { history, current }] = mount(() => library.createStateHistory(1));
        handlers.set(2);
        flush();
        handlers.set(3);
        flush();
        handlers.set(4);
        flush();
        handlers.back();
        flush();
        handlers.reset();
        flush();
        expect([value(), history(), current()]).toEqual([1, [1], 0]);
      },
    },
    {
      id: "createStateHistory.reset.latest-initial-value",
      says: "reset returns to the initial value as it is when reset runs",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const [initial, setInitial] = createSignal(1);
        const [value, { set, reset }, { history }] = mount(() =>
          library.createStateHistory(initial),
        );
        set(2);
        setInitial(7);
        flush();
        expect(history()).toEqual([1, 2]);
        reset();
        flush();
        expect([value(), history()]).toEqual([7, [7]]);
      },
    },
    {
      id: "createStateHistory.request.staged-in-one-tick",
      says: "each command decides on the history the commands before it in the same tick left",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [value, { set, back }, { history, current }] = mount(() =>
          library.createStateHistory(1),
        );
        set(2);
        set(3);
        back();
        set(4);
        flush();
        expect([value(), history(), current()]).toEqual([4, [1, 2, 4], 2]);
      },
    },
    {
      id: "createStateHistory.server.initial-value",
      says: "shows the initial value on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const shown: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const [value, , { history, current }] = library.createStateHistory(1);
            shown.push(value(), history(), current());
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(shown).toEqual([1, [1], 0]);
      },
    },
  ],
};

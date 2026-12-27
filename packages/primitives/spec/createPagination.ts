import { NotReadyError } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { heldUpdates, lateOptions, pageThatWaits } from "#/spec/loading.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { PaginationOptions } from "#/src/index.ts";

type Page = Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">;

function pages({ library, mount, flush }: Page, options: PaginationOptions) {
  const calls: number[] = [];
  const pagination = mount(() =>
    library.createPagination({ onChange: (page) => calls.push(page), ...options }),
  );
  const after = (move: () => void) => {
    move();
    flush();
    return pagination.active();
  };
  return { ...pagination, calls, after };
}

export const createPaginationSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createPagination.initial.first-page",
      says: "starts at page 1 and shows it with the pages around it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { active, range } = pages(env, { total: 10 });
        expect([active(), range()]).toEqual([1, [1, 2, 3, 4, 5, "dots", 10]]);
      },
    },
    {
      id: "createPagination.initial.initial-page",
      says: "starts at initialPage, read once, as it is given",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [initialPage, setInitialPage] = env.createSignal(4);
        const { active } = pages(env, { total: 9, initialPage });
        setInitialPage(6);
        env.flush();
        expect(active()).toBe(4);
        expect(pages(env, { total: 9, initialPage: 40 }).active()).toBe(40);
      },
    },
    {
      id: "createPagination.start.start-value",
      says: "starts at startValue, cut to a whole number of at least 1, and goes no lower",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { active, range, previous, after } = pages(env, { total: 15, startValue: 5.7 });
        expect([active(), range()]).toEqual([5, [5, 6, 7, 8, 9, "dots", 15]]);
        expect(after(previous)).toBe(5);
        expect(pages(env, { total: 3, startValue: -2 }).range()).toEqual([1, 2, 3]);
      },
    },
    {
      id: "createPagination.total.whole-number",
      says: "cuts total to a whole number, and one that is NaN or below startValue counts as startValue",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect(pages(env, { total: 45.21 }).range().at(-1)).toBe(45);
        expect(pages(env, { total: -5 }).range()).toEqual([1]);
        expect(pages(env, { total: Number.NaN }).range()).toEqual([1]);
        expect(pages(env, { total: 3, startValue: 5 }).range()).toEqual([5]);
      },
    },
    {
      id: "createPagination.total.returned",
      says: "returns total as it is given and startValue as the first page, a whole number of at least 1, and both follow their options",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [given, setGiven] = env.createSignal({ total: 45.21, startValue: 5.7 });
        const { total, startValue } = pages(env, {
          total: () => given().total,
          startValue: () => given().startValue,
        });
        expect([total(), startValue()]).toEqual([45.21, 5]);
        setGiven({ total: 0, startValue: -2 });
        env.flush();
        expect([total(), startValue()]).toEqual([0, 1]);
        expect(pages(env, { total: 3 }).startValue()).toBe(1);
      },
    },
    {
      id: "createPagination.moves.set-page",
      says: "setPage goes to a page, and to the nearest end for a page outside, and calls onChange with where it goes",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { calls, setPage, after } = pages(env, { total: 9, startValue: 2 });
        expect([5, 99, -3].map((page) => after(() => setPage(page)))).toEqual([5, 9, 2]);
        expect(calls).toEqual([5, 9, 2]);
      },
    },
    {
      id: "createPagination.moves.steps-and-ends",
      says: "next and previous move by one page and stop at the ends, first and last go to them",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { next, previous, first, last, after } = pages(env, { total: 5 });
        const moves = [next, last, next, previous, first, previous];
        expect(moves.map(after)).toEqual([2, 5, 5, 4, 1, 1]);
      },
    },
    {
      id: "createPagination.range.constant-length",
      says: "keeps the length of range while the active page moves, for every number of siblings and boundaries up to 3",
      status: "holds",
      env: "browser",
      check: (env) => {
        const lengths = [0, 1, 2, 3].flatMap((siblings) =>
          [0, 1, 2, 3].map((boundaries) => {
            const { range, setPage, after } = pages(env, { total: 20, siblings, boundaries });
            const seen = Array.from({ length: 20 }, (_, index) => {
              after(() => setPage(index + 1));
              return range().length;
            });
            return [...new Set(seen)];
          }),
        );
        expect(lengths).toEqual(
          [0, 1, 2, 3].flatMap((siblings) =>
            [0, 1, 2, 3].map((boundaries) => [siblings * 2 + 3 + boundaries * 2]),
          ),
        );
      },
    },
    {
      id: "createPagination.range.siblings-and-boundaries",
      says: "shows siblings pages on each side of the active one and boundaries pages at each end, with dots on the side or sides that leave pages out",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { range, setPage, after } = pages(env, { total: 20, siblings: 2, boundaries: 2 });
        const at = (page: number) => {
          after(() => setPage(page));
          return range();
        };
        expect(at(2)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, "dots", 19, 20]);
        expect(at(9)).toEqual([1, 2, "dots", 7, 8, 9, 10, 11, "dots", 19, 20]);
        expect(at(18)).toEqual([1, 2, "dots", 13, 14, 15, 16, 17, 18, 19, 20]);
        expect(pages(env, { total: 20, initialPage: 9, boundaries: 0 }).range()).toEqual([
          "dots",
          8,
          9,
          10,
          "dots",
        ]);
      },
    },
    {
      id: "createPagination.range.no-single-page-behind-dots",
      says: "shows the page itself where dots would hide only that one, and every page when they fit",
      status: "holds",
      env: "browser",
      check: (env) => {
        expect(pages(env, { total: 10, initialPage: 4 }).range()).toEqual([
          1,
          2,
          3,
          4,
          5,
          "dots",
          10,
        ]);
        expect(pages(env, { total: 7, initialPage: 4 }).range()).toEqual([1, 2, 3, 4, 5, 6, 7]);
      },
    },
    {
      id: "createPagination.controlled.leaves-to-on-change",
      says: "shows page while it reads a number, leaves each request to onChange, and follows a consumer that writes it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [page, setPage] = env.createSignal<number | undefined>(7);
        const { active, next, last, calls, after } = pages(env, { total: 20, page });
        expect([after(next), after(last), calls]).toEqual([7, 7, [8, 20]]);
        setPage(8);
        env.flush();
        expect(active()).toBe(8);
      },
    },
    {
      id: "createPagination.request.unchanged-calls-nothing",
      says: "calls nothing for a request for the active page while uncontrolled, or for one that repeats the request before it in the same tick",
      status: "holds",
      env: "browser",
      check: (env) => {
        const plain = pages(env, { total: 3 });
        plain.previous();
        plain.setPage(1);
        env.flush();
        const [page] = env.createSignal<number | undefined>(2);
        const controlled = pages(env, { total: 3, page });
        controlled.setPage(3);
        controlled.setPage(3);
        env.flush();
        expect([plain.calls, controlled.calls]).toEqual([[], [3]]);
      },
    },
    {
      id: "createPagination.request.decides-on-staged",
      says: "decides each move on the page the moves before it in the same tick asked for",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { active, next, calls } = pages(env, { total: 9 });
        next();
        next();
        env.flush();
        expect([active(), calls]).toEqual([3, [2, 3]]);
      },
    },
    {
      id: "createPagination.request.held-update",
      says: "while the page keeps the old rows because the new ones load, a controlled request decides on the page the consumer last wrote, and calls onChange again for a page the consumer took back",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [page, setPage] = env.createSignal(4);
        const [takes, calls] = [{ requests: true }, new Array<number>()];
        const { waiting, load } = heldUpdates(env);
        const made: { pagination?: ReturnType<typeof env.library.createPagination> } = {};
        const shown = pageThatWaits(env, () => {
          made.pagination = env.library.createPagination({
            total: 9,
            page,
            onChange: (asked) => {
              calls.push(asked);
              if (takes.requests) setPage(asked);
            },
          });
          const rows = waiting(page);
          return () => `rows of ${rows()}`;
        });
        const { pagination } = made;
        if (!pagination) throw new Error("the page has no pagination");
        const ask = (request: () => void) => {
          request();
          env.flush();
        };
        ask(pagination.next);
        ask(pagination.next);
        expect([shown.text(), calls]).toEqual(["rows of 4", [5, 6]]);
        ask(() => setPage(4));
        ask(() => pagination.setPage(6));
        expect(calls).toEqual([5, 6, 6]);
        takes.requests = false;
        ask(pagination.next);
        ask(pagination.next);
        expect(calls).toEqual([5, 6, 6, 7, 7]);
        await load();
        expect([shown.text(), pagination.active()]).toEqual(["rows of 6", 6]);
      },
    },
    {
      id: "createPagination.options.live",
      says: "follows total, siblings, boundaries and startValue as they change, and leaves the active page where it is until the next move",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [total, setTotal] = env.createSignal(10);
        const [siblings, setSiblings] = env.createSignal(1);
        const { active, range, next, calls, after } = pages(env, {
          total,
          siblings,
          initialPage: 9,
        });
        setTotal(5);
        env.flush();
        expect([active(), range(), calls]).toEqual([9, [1, 2, 3, 4, 5], []]);
        expect(after(next)).toBe(5);
        setTotal(30);
        setSiblings(0);
        env.flush();
        expect(range()).toEqual([1, "dots", 5, "dots", 30]);
      },
    },
    {
      id: "createPagination.options.loading",
      says: "waits for options that are still loading, then shows their pages, and the component's body runs once",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { late, load } = lateOptions(env);
        const shown = pageThatWaits(env, () => {
          const { active, range } = env.library.createPagination({
            total: late(4),
            initialPage: late(2),
          });
          return () => `${active()} of ${range().join(" ")}`;
        });
        expect(shown.text()).toBe("loading");
        await load(() => expect(shown.text()).not.toBe("loading"));
        expect([shown.text(), shown.bodies()]).toEqual(["2 of 1 2 3 4", 1]);
      },
    },
    {
      id: "createPagination.options.loading-request",
      says: "a request made while total, page or initialPage is still loading throws Solid's NotReadyError and changes nothing, and one made while startValue loads takes its default",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const option of ["total", "page", "initialPage"] as const) {
          const { late, load } = lateOptions(env);
          const loading = env.mount(() => late(3));
          const { active, setPage, next, previous, first, last, calls } = pages(env, {
            total: 5,
            [option]: loading,
          });
          for (const move of [() => setPage(2), next, previous, first, last]) {
            expect(move).toThrow(NotReadyError);
          }
          await load(loading);
          expect([active(), calls]).toEqual([option === "total" ? 1 : 3, []]);
          next();
          expect(calls).toEqual([option === "total" ? 2 : 4]);
        }
        const { late } = lateOptions(env);
        const { after, first } = pages(env, {
          total: 5,
          initialPage: 4,
          startValue: env.mount(() => late(3)),
        });
        expect(after(first)).toBe(1);
      },
    },
    {
      id: "createPagination.lifecycle.owner-gone",
      says: "once its owner is disposed every request does nothing, and reads no option",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [total, setTotal] = env.createSignal<{ pages: number } | undefined>({ pages: 5 });
        const { setPage, next, previous, first, last, calls } = pages(env, {
          total: () => {
            const given = total();
            if (given === undefined) throw new Error("read after its owner");
            return given.pages;
          },
        });
        env.unmount();
        setTotal(undefined);
        env.flush();
        for (const move of [() => setPage(2), next, previous, first, last]) move();
        env.flush();
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createPagination.server.initial-value",
      says: "renders the first page and its row on the server without a browser global",
      status: "holds",
      env: "server",
      check: (env) => {
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { active, range, total, startValue } = env.library.createPagination({
            total: 10,
            initialPage: 5,
          });
          see(active(), range(), total(), startValue());
        });
        expect(touched).toEqual([]);
        expect(seen).toEqual([5, [1, "dots", 4, 5, 6, "dots", 10], 10, 1]);
      },
    },
  ],
};

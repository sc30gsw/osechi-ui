import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { atScroll } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

type Library = PrimitiveBrowserEnv["library"];
type Options = NonNullable<Parameters<Library["createHeadroom"]>[0]>;

function headroomIn({ library, mount }: PrimitiveBrowserEnv, options: Options = {}) {
  const calls: string[] = [];
  const headroom = mount(() =>
    library.createHeadroom({
      onPin: () => calls.push("onPin"),
      onFix: () => calls.push("onFix"),
      onRelease: () => calls.push("onRelease"),
      ...options,
    }),
  );
  return {
    calls: () => calls.splice(0),
    shown: () => [headroom.pinned(), Number(headroom.scrollProgress().toFixed(6))],
  };
}

type Seen = ReturnType<ReturnType<typeof headroomIn>["shown"]>;

async function shownAfter(
  env: PrimitiveBrowserEnv,
  start: number,
  positions: readonly number[],
  options?: Options,
): Promise<Seen[]> {
  const seen: Seen[] = [];
  await atScroll(env, start, async (scroll) => {
    const { shown } = headroomIn(env, options);
    seen.push(shown());
    for (const y of positions) {
      await scroll.to(y);
      seen.push(shown());
    }
  });
  return seen;
}

async function callsAfter(
  env: PrimitiveBrowserEnv,
  start: number,
  positions: readonly number[],
  options?: Options,
): Promise<string[][]> {
  const seen: string[][] = [];
  await atScroll(env, start, async (scroll) => {
    const { calls } = headroomIn(env, options);
    seen.push(calls());
    for (const y of positions) {
      await scroll.to(y);
      seen.push(calls());
    }
  });
  return seen;
}

export const createHeadroomSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createHeadroom.live.in-the-zone",
      says: "shows fully, and calls onPin and onFix, when the page goes live at or above fixedAt",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [])).toEqual([[true, 1]]);
        expect(await callsAfter(env, 100, [], { fixedAt: 100 })).toEqual([["onPin", "onFix"]]);
      },
    },
    {
      id: "createHeadroom.live.past-the-zone",
      says: "starts hidden and calls nothing when the page goes live past fixedAt, however near",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 30, [])).toEqual([[false, 0]]);
        expect(await callsAfter(env, 30, [])).toEqual([[]]);
      },
    },
    {
      id: "createHeadroom.zone.stays-visible",
      says: "stays fully visible while the position is at or above fixedAt",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [50, 100], { fixedAt: 100 })).toEqual([
          [true, 1],
          [true, 1],
          [true, 1],
        ]);
      },
    },
    {
      id: "createHeadroom.zone.scroll-back-shows-fully",
      says: "shows fully again when the scroll returns to the fixed zone",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [500, 90], { fixedAt: 100 })).toEqual([
          [true, 1],
          [false, 0],
          [true, 1],
        ]);
      },
    },
    {
      id: "createHeadroom.progress.hides-by-the-distance-scrolled",
      says: "hides by the distance scrolled past fixedAt over scrollDistance",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const options = { fixedAt: 100, scrollDistance: 200 };
        expect(await shownAfter(env, 0, [150, 200, 300], options)).toEqual([
          [true, 1],
          [true, 0.75],
          [true, 0.5],
          [false, 0],
        ]);
      },
    },
    {
      id: "createHeadroom.progress.reveals-on-the-way-up",
      says: "comes back by the distance scrolled up over scrollDistance",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [500, 470, 440])).toEqual([
          [true, 1],
          [false, 0],
          [true, 0.3],
          [true, 0.6],
        ]);
      },
    },
    {
      id: "createHeadroom.progress.clamped",
      says: "never goes below 0 or above 1, however far the page scrolls",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [5000, 4000, 4050])).toEqual([
          [true, 1],
          [false, 0],
          [true, 1],
          [true, 0.5],
        ]);
      },
    },
    {
      id: "createHeadroom.progress.reversal",
      says: "goes on from where it was when the scroll turns, each scroll by its own distance and direction",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await shownAfter(env, 0, [75, 50, 75])).toEqual([
          [true, 1],
          [true, 0.25],
          [true, 0.5],
          [true, 0.25],
        ]);
      },
    },
    {
      id: "createHeadroom.callbacks.release-once",
      says: "calls onRelease once when the scroll goes down outside the fixed zone",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await callsAfter(env, 0, [100, 150, 200])).toEqual([
          ["onPin", "onFix"],
          ["onRelease"],
          [],
          [],
        ]);
      },
    },
    {
      id: "createHeadroom.callbacks.pin-once-on-the-way-up",
      says: "calls onPin once when the scroll turns up outside the fixed zone, and onRelease only after it turns down again",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await callsAfter(env, 500, [450, 400, 350, 420])).toEqual([
          [],
          ["onPin"],
          [],
          [],
          ["onRelease"],
        ]);
      },
    },
    {
      id: "createHeadroom.callbacks.enter-the-zone",
      says: "calls onPin and onFix when the scroll enters the fixed zone, and onFix alone when it is pinned already",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const options = { fixedAt: 100 };
        expect(await callsAfter(env, 500, [90, 40], options)).toEqual([[], ["onPin", "onFix"], []]);
        expect(await callsAfter(env, 500, [400, 90], options)).toEqual([[], ["onPin"], ["onFix"]]);
      },
    },
    {
      id: "createHeadroom.callbacks.latest-one-runs",
      says: "reads each callback when it calls it, so the latest one runs",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 500, async (scroll) => {
          const seen: string[] = [];
          const options = { onPin: () => seen.push("first") };
          env.mount(() => env.library.createHeadroom(options));
          options.onPin = () => seen.push("latest");
          await scroll.to(400);
          expect(seen).toEqual(["latest"]);
        }),
    },
    {
      id: "createHeadroom.resize.baseline-read-at-settle",
      says: "reads the position again when a resize settles, so the next scroll counts from there",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 0, async (scroll) => {
          const { shown } = headroomIn(env);
          await scroll.to(50);
          await scroll.resize();
          scroll.moveSilently(500);
          await scroll.settled();
          await scroll.to(490);
          expect(shown()).toEqual([true, 0.6]);
        }),
    },
    {
      id: "createHeadroom.resize.progress-waits",
      says: "keeps the progress through scrolls outside the fixed zone while a resize settles, and calls nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 0, async (scroll) => {
          const { shown, calls } = headroomIn(env);
          await scroll.to(50);
          calls();
          await scroll.resize();
          await scroll.to(80);
          await scroll.to(30);
          expect([shown(), calls()]).toEqual([[true, 0.5], []]);
          await scroll.settled();
          await scroll.to(40);
          expect(shown()).toEqual([true, 0.4]);
        }),
    },
    {
      id: "createHeadroom.resize.zone",
      says: "shows fully, and calls onPin and onFix, when a scroll while a resize settles puts the page in the fixed zone",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 0, async (scroll) => {
          const { shown, calls } = headroomIn(env);
          await scroll.to(500);
          calls();
          await scroll.resize();
          await scroll.to(0);
          expect([shown(), calls()]).toEqual([
            [true, 1],
            ["onPin", "onFix"],
          ]);
        }),
    },
    {
      id: "createHeadroom.options.defaults",
      says: "takes fixedAt 0 and scrollDistance 100 when it is given neither",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const given = { fixedAt: 0, scrollDistance: 100 };
        const seen = await shownAfter(env, 0, [1, 40]);
        expect(seen).toEqual([
          [true, 1],
          [true, 0.99],
          [true, 0.6],
        ]);
        expect(await shownAfter(env, 0, [1, 40], given)).toEqual(seen);
      },
    },
    {
      id: "createHeadroom.options.change-starts-over",
      says: "starts over from the current position when a live fixedAt or scrollDistance changes",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 0, async (scroll) => {
          const [fixedAt, setFixedAt] = env.createSignal(0);
          const [scrollDistance, setScrollDistance] = env.createSignal(100);
          const { shown } = headroomIn(env, { fixedAt, scrollDistance });
          await scroll.to(50);
          setScrollDistance(200);
          env.flush();
          expect(shown()).toEqual([false, 0]);
          await scroll.to(20);
          expect(shown()).toEqual([true, 0.15]);
          setFixedAt(100);
          env.flush();
          expect(shown()).toEqual([true, 1]);
        }),
    },
    {
      id: "createHeadroom.options.no-distance",
      says: "hides or shows fully at any scroll when scrollDistance is 0 or below",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const scrollDistance of [0, -50]) {
          expect(await shownAfter(env, 0, [300, 299, 301], { scrollDistance })).toEqual([
            [true, 1],
            [false, 0],
            [true, 1],
            [false, 0],
          ]);
        }
      },
    },
    {
      id: "createHeadroom.lifecycle.dispose-stops-following",
      says: "stops following the window, and calls nothing, once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        atScroll(env, 0, async (scroll) => {
          const { shown, calls } = headroomIn(env);
          await scroll.to(50);
          calls();
          env.unmount();
          await scroll.to(0);
          expect([shown(), calls()]).toEqual([[true, 0.5], []]);
        }),
    },
    {
      id: "createHeadroom.server.loading-value",
      says: "is pinned with a progress of 1 on the server, where it calls nothing and reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { pinned, scrollProgress } = env.library.createHeadroom({
            onPin: () => see("onPin"),
            onFix: () => see("onFix"),
          });
          see(pinned(), scrollProgress());
        });
        expect(read).toEqual({ touched: [], seen: [true, 1] });
      },
    },
  ],
};

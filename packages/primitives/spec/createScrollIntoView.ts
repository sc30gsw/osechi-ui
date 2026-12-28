import { createMemo } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import { fakeMatchMedia } from "#/spec/fake-match-media.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { type Frames, heldFrames } from "#/spec/frames.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { ScrollIntoViewOptions } from "#/src/index.ts";

const targetAt = 1000;
const viewSize = 300;
const targetSize = 40;

function block(parent: Element, width: number, height: number): HTMLElement {
  const element = document.createElement("div");
  Object.assign(element.style, { flex: "none", width: `${width}px`, height: `${height}px` });
  parent.append(element);
  return element;
}

function scrollArea(axis: "x" | "y" = "y"): { area: HTMLElement; target: HTMLElement } {
  const area = block(document.body, viewSize, viewSize);
  Object.assign(area.style, {
    display: "flex",
    flexDirection: axis === "y" ? "column" : "row",
    overflow: "auto",
    scrollbarWidth: "none",
  });
  const along = (size: number) =>
    axis === "y" ? block(area, viewSize, size) : block(area, size, viewSize);
  along(targetAt);
  const target = along(targetSize);
  along(3000);
  return { area, target };
}

function started(env: PrimitiveBrowserEnv, options?: ScrollIntoViewOptions, axis?: "x" | "y") {
  const { area, target } = scrollArea(axis);
  const calls: string[] = [];
  const hook = env.mount(() =>
    env.library.createScrollIntoView({
      onScrollFinish: () => calls.push("finish"),
      onScrollCancel: () => calls.push("cancel"),
      ...options,
    }),
  );
  hook.scrollableRef(area);
  hook.targetRef(target);
  env.flush();
  return { area, target, calls, hook };
}

function withFrames(env: PrimitiveBrowserEnv, run: (frames: Frames) => void): void {
  const frames = heldFrames(env.replaced);
  try {
    run(frames);
  } finally {
    env.unmount();
    frames.restore();
  }
}

function landing(
  env: PrimitiveBrowserEnv,
  options: ScrollIntoViewOptions,
  alignment: "start" | "end" | "center",
  from = 0,
): number {
  const axis = options.axis === "x" ? "x" : "y";
  const { area, hook } = started(env, { duration: 0, ...options }, axis);
  const side = axis === "x" ? "scrollLeft" : "scrollTop";
  area[side] = from;
  hook.scrollIntoView({ alignment });
  const position = area[side];
  env.unmount();
  area.remove();
  return position;
}

export const createScrollIntoViewSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createScrollIntoView.scroll.animates-over-the-duration",
      says: "moves the element that scrolls to the target over the duration, then calls onScrollFinish once",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 400 });
          hook.scrollIntoView();
          env.flush();
          expect([area.scrollTop, hook.scrolling(), calls]).toEqual([0, true, []]);
          frames.pass(100);
          expect(area.scrollTop).toBe(targetAt / 8);
          frames.pass(100);
          expect([area.scrollTop, calls]).toEqual([targetAt / 2, []]);
          frames.pass(200);
          env.flush();
          expect([area.scrollTop, hook.scrolling(), calls]).toEqual([targetAt, false, ["finish"]]);
          expect(frames.waiting()).toBe(0);
        }),
    },
    {
      id: "createScrollIntoView.scroll.takes-1250-ms-by-default",
      says: "takes 1250 ms when no duration is given",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env);
          hook.scrollIntoView();
          frames.pass(1249);
          expect(calls).toEqual([]);
          frames.pass(1);
          expect([area.scrollTop, calls]).toEqual([targetAt, ["finish"]]);
        }),
    },
    {
      id: "createScrollIntoView.scroll.a-late-frame-ends-at-the-target",
      says: "lands on the target when a frame comes after the duration is over",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          for (const duration of [1, 25]) {
            const { area, calls, hook } = started(env, { duration });
            hook.scrollIntoView();
            frames.pass(duration + 32);
            env.flush();
            expect([area.scrollTop, hook.scrolling(), calls]).toEqual([
              targetAt,
              false,
              ["finish"],
            ]);
          }
        }),
    },
    {
      id: "createScrollIntoView.scroll.no-duration-is-at-once",
      says: "is at the target, with onScrollFinish called, before scrollIntoView returns when the duration is 0",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 0 });
          hook.scrollIntoView();
          expect([area.scrollTop, calls, frames.waiting()]).toEqual([targetAt, ["finish"], 0]);
          env.flush();
          expect(hook.scrolling()).toBe(false);
        }),
    },
    {
      id: "createScrollIntoView.scroll.smooth-scrolling-by-css",
      says: "is at the target at once in an element, or on a page, whose scroll-behavior is smooth",
      status: "holds",
      env: "browser",
      check: (env) => {
        const page = document.documentElement;
        const { area, hook } = started(env, { duration: 0 });
        area.style.scrollBehavior = "smooth";
        hook.scrollIntoView();
        expect(area.scrollTop).toBe(targetAt);
        const target = block(document.body, targetSize, targetSize);
        target.style.marginTop = "2000px";
        block(document.body, targetSize, 5000);
        const whole = env.mount(() => env.library.createScrollIntoView({ duration: 0 }));
        whole.targetRef(target);
        env.flush();
        page.style.scrollBehavior = "smooth";
        try {
          whole.scrollIntoView();
          expect(Math.abs(target.getBoundingClientRect().top)).toBeLessThan(20);
        } finally {
          page.style.scrollBehavior = "";
        }
      },
    },
    {
      id: "createScrollIntoView.scroll.reduced-motion-is-at-once",
      says: "is at the target at once when the user prefers reduced motion",
      status: "holds",
      env: "browser",
      check: (env) => {
        const media = fakeMatchMedia(env.replaced, true);
        try {
          const { area, calls, hook } = started(env);
          hook.scrollIntoView();
          expect([area.scrollTop, calls]).toEqual([targetAt, ["finish"]]);
        } finally {
          media.restore();
        }
      },
    },
    {
      id: "createScrollIntoView.scroll.a-new-call-starts-over",
      says: "starts a full scroll from where it is when it is called while a scroll runs, and finishes once",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 400 });
          hook.scrollIntoView();
          frames.pass(200);
          hook.scrollIntoView();
          expect([area.scrollTop, frames.waiting()]).toEqual([targetAt / 2, 1]);
          frames.pass(399);
          expect(calls).toEqual([]);
          frames.pass(1);
          expect([area.scrollTop, calls]).toEqual([targetAt, ["finish"]]);
        }),
    },
    {
      id: "createScrollIntoView.scroll.onscrollfinish-can-start-the-next",
      says: "keeps scrolling true when onScrollFinish starts the next scroll",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const next = { run: () => undefined as void };
          const { hook } = started(env, { duration: 400, onScrollFinish: () => next.run() });
          next.run = () => {
            next.run = () => undefined;
            hook.scrollIntoView({ alignment: "end" });
          };
          hook.scrollIntoView();
          frames.pass(400);
          env.flush();
          expect([hook.scrolling(), frames.waiting()]).toEqual([true, 1]);
          frames.pass(400);
          env.flush();
          expect([hook.scrolling(), frames.waiting()]).toEqual([false, 0]);
        }),
    },
    {
      id: "createScrollIntoView.easing.gets-progress-from-0-to-1",
      says: "gives easing the time gone, never below 0 or above 1, and 1 last",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const given: number[] = [];
          const { area, hook } = started(env, {
            duration: 40,
            easing: (progress) => {
              given.push(progress);
              return progress;
            },
          });
          hook.scrollIntoView();
          frames.pass(10);
          expect(area.scrollTop).toBe(targetAt / 4);
          frames.pass(500);
          expect([given, area.scrollTop]).toEqual([[0, 0.25, 1], targetAt]);
        }),
    },
    {
      id: "createScrollIntoView.cancel.stops-and-calls-nothing",
      says: "stops where it is and calls nothing when cancel is called, and a later call takes the full duration",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 400 });
          hook.scrollIntoView();
          frames.pass(200);
          hook.cancel();
          env.flush();
          expect([hook.scrolling(), frames.waiting()]).toEqual([false, 0]);
          frames.pass(400);
          expect([area.scrollTop, calls]).toEqual([targetAt / 2, []]);
          hook.scrollIntoView();
          frames.pass(399);
          expect(calls).toEqual([]);
          frames.pass(1);
          expect([area.scrollTop, calls]).toEqual([targetAt, ["finish"]]);
        }),
    },
    {
      id: "createScrollIntoView.user.a-wheel-or-touch-stops-it",
      says: "ends at the next frame and calls onScrollCancel once when the user turns the wheel or moves a finger",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          for (const type of ["wheel", "touchmove"]) {
            const { area, calls, hook } = started(env, { duration: 400 });
            hook.scrollIntoView();
            frames.pass(100);
            window.dispatchEvent(new Event(type));
            window.dispatchEvent(new Event(type));
            expect(calls).toEqual([]);
            frames.pass(100);
            env.flush();
            expect([area.scrollTop, hook.scrolling(), calls, frames.waiting()]).toEqual([
              targetAt / 2,
              false,
              ["cancel"],
              0,
            ]);
          }
        }),
    },
    {
      id: "createScrollIntoView.user.a-wheel-before-a-scroll-stops-nothing",
      says: "is not stopped by a wheel that came before the call",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { calls, hook } = started(env, { duration: 400 });
          window.dispatchEvent(new Event("wheel"));
          hook.scrollIntoView();
          frames.pass(400);
          expect(calls).toEqual(["finish"]);
        }),
    },
    {
      id: "createScrollIntoView.user.a-stopped-wheel-counts",
      says: "is stopped by a wheel whose propagation the page stops",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 400 });
          area.addEventListener("wheel", (event) => event.stopPropagation(), { passive: true });
          hook.scrollIntoView();
          area.dispatchEvent(new Event("wheel", { bubbles: true }));
          frames.pass(100);
          expect(calls).toEqual(["cancel"]);
        }),
    },
    {
      id: "createScrollIntoView.user.not-cancelable",
      says: "goes on to the target through a wheel when cancelable is false at the time of the wheel",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const [cancelable, setCancelable] = env.createSignal(true);
          const { area, calls, hook } = started(env, { duration: 400, cancelable });
          hook.scrollIntoView();
          setCancelable(false);
          env.flush();
          window.dispatchEvent(new Event("wheel"));
          frames.pass(400);
          expect([area.scrollTop, calls]).toEqual([targetAt, ["finish"]]);
        }),
    },
    {
      id: "createScrollIntoView.placement.alignment-and-offset",
      says: "aligns the target with the start, the end or the center of the view on either axis, and keeps the offset from the start or the end",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const axis of ["x", "y"] as const) {
          expect([
            landing(env, { axis }, "start"),
            landing(env, { axis, offset: 20 }, "start"),
            landing(env, { axis }, "end"),
            landing(env, { axis, offset: 20 }, "end"),
            landing(env, { axis, offset: 20 }, "center"),
          ]).toEqual([
            targetAt,
            targetAt - 20,
            targetAt + targetSize - viewSize,
            targetAt + targetSize - viewSize + 20,
            targetAt + targetSize / 2 - viewSize / 2,
          ]);
        }
      },
    },
    {
      id: "createScrollIntoView.placement.a-target-at-the-start-stays",
      says: "moves nothing when the target is at the start of the view already, whatever the alignment and the offset",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const axis of ["x", "y"] as const) {
          for (const alignment of ["start", "end", "center"] as const) {
            expect(landing(env, { axis, offset: 20 }, alignment, targetAt)).toBe(targetAt);
          }
        }
      },
    },
    {
      id: "createScrollIntoView.placement.a-row-in-view-stays",
      says: "with isList, leaves a target that is inside the view where it is, scrolls to one before the start of the view for start and to one after its end for end, and leaves one on the other side out of view",
      status: "holds",
      env: "browser",
      check: (env) => {
        const inside = targetAt - 100;
        const past = targetAt + 100;
        for (const axis of ["x", "y"] as const) {
          const list = { axis, isList: true };
          expect([
            landing(env, list, "start", inside),
            landing(env, { axis }, "start", inside),
            landing(env, list, "start", past),
            landing(env, list, "end", inside),
            landing(env, { axis }, "end", inside),
            landing(env, list, "end", 0),
            landing(env, list, "start", 0),
            landing(env, list, "end", past + targetSize),
            landing(env, list, "center", inside),
          ]).toEqual([
            inside,
            targetAt,
            targetAt,
            inside,
            targetAt + targetSize - viewSize,
            targetAt + targetSize - viewSize,
            0,
            past + targetSize,
            targetAt + targetSize / 2 - viewSize / 2,
          ]);
        }
      },
    },
    {
      id: "createScrollIntoView.placement.a-row-near-the-edge",
      says: "with isList on the x axis, scrolls to a target within its own width of the edge, and on the y axis leaves it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const near = targetAt - targetSize;
        expect([
          landing(env, { axis: "x", isList: true }, "start", near),
          landing(env, { axis: "y", isList: true }, "start", near),
        ]).toEqual([targetAt, near]);
      },
    },
    {
      id: "createScrollIntoView.page.scrolls-the-page",
      says: "scrolls the page on either axis when scrollableRef is on no element, by the size of the window",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const margin = document.body.style.margin;
        document.body.style.margin = "0";
        try {
          const wide = block(document.body, 5000, 5000);
          wide.style.position = "relative";
          const target = block(wide, targetSize, targetSize);
          Object.assign(target.style, { position: "absolute", top: "2000px", left: "1500px" });
          const page = document.documentElement;
          const [axis, setAxis] = createSignal<"x" | "y">("y");
          const hook = mount(() => library.createScrollIntoView({ duration: 0, axis }));
          hook.targetRef(target);
          flush();
          hook.scrollIntoView();
          expect([page.scrollLeft, page.scrollTop]).toEqual([0, 2000]);
          hook.scrollIntoView({ alignment: "end" });
          expect(page.scrollTop).toBe(2000 + targetSize - window.innerHeight);
          setAxis("x");
          flush();
          hook.scrollIntoView();
          expect(page.scrollLeft).toBe(1500);
          hook.scrollIntoView({ alignment: "end" });
          expect(page.scrollLeft).toBe(1500 + targetSize - window.innerWidth);
        } finally {
          document.body.style.margin = margin;
        }
      },
    },
    {
      id: "createScrollIntoView.ref.no-target",
      says: "does nothing while targetRef holds no element",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area } = scrollArea();
          area.scrollTop = 500;
          const calls: string[] = [];
          const hook = env.mount(() =>
            env.library.createScrollIntoView({
              duration: 0,
              onScrollFinish: () => calls.push("finish"),
            }),
          );
          hook.scrollableRef(area);
          env.flush();
          hook.scrollIntoView();
          env.flush();
          expect([area.scrollTop, hook.scrolling(), calls, frames.waiting()]).toEqual([
            500,
            false,
            [],
            0,
          ]);
        }),
    },
    {
      id: "createScrollIntoView.ref.scrollable-removed",
      says: "stops, and moves nothing else, when the branch that rendered the element that scrolls is gone",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, target } = scrollArea();
          block(document.body, 100, 5000);
          const calls: string[] = [];
          const hook = env.mount(() =>
            env.library.createScrollIntoView({
              duration: 400,
              onScrollCancel: () => calls.push("cancel"),
            }),
          );
          const leave = branch(() => {
            hook.scrollableRef(area);
            hook.targetRef(target);
          });
          env.flush();
          hook.scrollIntoView();
          frames.pass(100);
          leave();
          area.remove();
          env.flush();
          frames.pass(100);
          env.flush();
          expect([
            document.documentElement.scrollTop,
            hook.scrolling(),
            calls,
            frames.waiting(),
          ]).toEqual([0, false, [], 0]);
        }),
    },
    {
      id: "createScrollIntoView.options.loading",
      says: "scrolls by the default of an option that is still loading, and by its value once it has loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const answer = Promise.withResolvers<{
          offset: number;
          easing: (progress: number) => number;
        }>();
        const { area, target } = scrollArea();
        const hook = env.mount(() => {
          const loaded = createMemo(() => answer.promise);
          return env.library.createScrollIntoView({
            duration: 0,
            offset: () => loaded().offset,
            get easing() {
              return loaded().easing;
            },
          });
        });
        hook.scrollableRef(area);
        hook.targetRef(target);
        env.flush();
        hook.scrollIntoView();
        expect(area.scrollTop).toBe(targetAt);
        answer.resolve({ offset: 20, easing: (progress) => progress / 2 });
        await answer.promise;
        env.flush();
        area.scrollTop = 0;
        hook.scrollIntoView();
        expect(area.scrollTop).toBe((targetAt - 20) / 2);
      },
    },
    {
      id: "createScrollIntoView.lifecycle.dispose",
      says: "stops when its owner is disposed, calls nothing, and scrolls nothing after",
      status: "holds",
      env: "browser",
      check: (env) =>
        withFrames(env, (frames) => {
          const { area, calls, hook } = started(env, { duration: 400 });
          hook.scrollIntoView();
          frames.pass(200);
          env.unmount();
          expect(frames.waiting()).toBe(0);
          frames.pass(200);
          hook.scrollIntoView();
          hook.cancel();
          expect([area.scrollTop, calls, frames.waiting()]).toEqual([targetAt / 2, [], 0]);
        }),
    },
    {
      id: "createScrollIntoView.server.does-nothing",
      says: "is not scrolling on the server, where its commands do nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { scrollIntoView, cancel, scrolling } = env.library.createScrollIntoView();
          scrollIntoView();
          cancel();
          see(scrolling());
        });
        expect(read).toEqual({ touched: [], seen: [false] });
      },
    },
  ],
};

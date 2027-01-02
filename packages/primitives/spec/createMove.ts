import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  calledFromAnEffect,
  callsNothingOnceDisposed,
  callsNothingOnceRerun,
  errorsOnTheWindow,
  hearsNoPressWhileDisposing,
  inArea,
  letsGoOfADrag,
  mouse,
  nextFrame,
  optionsThatLoad,
  placedArea,
  selectionStarts,
  stopsPropagation,
  taskAfterFrame,
  touch,
} from "#/spec/pointer.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { MoveHandlers, MovePosition } from "#/src/index.ts";

function shown({ x, y }: MovePosition): string {
  return `change ${x} ${y}`;
}

function recorded(): {
  calls: string[];
  onChange: (at: MovePosition) => void;
  handlers: MoveHandlers;
} {
  const calls: string[] = [];
  return {
    calls,
    onChange: (at) => calls.push(shown(at)),
    handlers: { onScrubStart: () => calls.push("start"), onScrubEnd: () => calls.push("end") },
  };
}

function moving(
  { library, mount, flush }: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  dir?: Parameters<typeof library.createMove>[2],
) {
  const element = placedArea();
  const { calls, onChange, handlers } = recorded();
  const { ref, active } = mount(() => library.createMove<HTMLElement>(onChange, handlers, dir));
  ref(element);
  flush();
  const settled = async () => {
    await taskAfterFrame();
    flush();
    return { active: active(), calls: calls.splice(0) };
  };
  return { element, ref, active, calls, settled };
}

export const createMoveSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMove.drag.press",
      says: "calls onScrubStart at the press, turns active, and gives the pressed position at the next frame",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, calls, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.25, 0.5));
        expect(calls).toEqual(["start"]);
        expect(await settled()).toEqual({ active: true, calls: ["start", "change 0.25 0.5"] });
      },
    },
    {
      id: "createMove.drag.start-position",
      says: "gives onScrubStart the pressed position, x from the right in rtl, and undefined for an element with no height",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = placedArea();
        const starts: (MovePosition | undefined)[] = [];
        const { ref } = mount(() =>
          library.createMove<HTMLElement>(
            () => undefined,
            { onScrubStart: (at) => starts.push(at) },
            "rtl",
          ),
        );
        ref(element);
        flush();
        mouse(element, "mousedown", inArea(0.25, 0.5));
        mouse(document, "mouseup");
        element.style.height = "0";
        mouse(element, "mousedown", inArea(0.25, 0.5));
        mouse(document, "mouseup");
        expect(starts).toEqual([{ x: 0.75, y: 0.5 }, undefined]);
      },
    },
    {
      id: "createMove.drag.once-per-frame",
      says: "gives the last position of a frame once, however often the pointer moved in it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.25, 0.5));
        await settled();
        mouse(document, "mousemove", inArea(0.5, 0.5));
        mouse(document, "mousemove", inArea(0.75, 0.25));
        expect(await settled()).toEqual({ active: true, calls: ["change 0.75 0.25"] });
      },
    },
    {
      id: "createMove.drag.outside",
      says: "follows the pointer outside the element, and keeps both numbers between 0 and 1",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.5, 0.5));
        await settled();
        mouse(document, "mousemove", inArea(4, -3));
        expect((await settled()).calls).toEqual(["change 1 0"]);
        mouse(document, "mousemove", inArea(-4, 3));
        expect((await settled()).calls).toEqual(["change 0 1"]);
      },
    },
    {
      id: "createMove.drag.release",
      says: "ends at the release, calls onScrubEnd in a later task, hears no move after it, and starts again at the next press",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, calls, active, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.5, 0.5));
        await settled();
        mouse(document, "mouseup");
        env.flush();
        expect({ active: active(), calls: [...calls] }).toEqual({ active: false, calls: [] });
        expect(await settled()).toEqual({ active: false, calls: ["end"] });
        mouse(document, "mousemove", inArea(0.75, 0.75));
        mouse(document, "mouseup");
        expect(await settled()).toEqual({ active: false, calls: [] });
        mouse(element, "mousedown", inArea(0.25, 0.25));
        expect(await settled()).toEqual({ active: true, calls: ["start", "change 0.25 0.25"] });
      },
    },
    {
      id: "createMove.drag.last-position-first",
      says: "gives the position that still waits for its frame before onScrubEnd runs",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.25, 0.5));
        mouse(document, "mousemove", inArea(0.75, 0.5));
        mouse(document, "mouseup");
        expect(await settled()).toEqual({
          active: false,
          calls: ["start", "change 0.75 0.5", "end"],
        });
      },
    },
    {
      id: "createMove.drag.pressed-again",
      says: "calls onScrubStart once for one drag, when a second button goes down during it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        mouse(element, "mousedown", inArea(0.25, 0.5));
        await settled();
        mouse(element, "mousedown", inArea(0.75, 0.5));
        expect(await settled()).toEqual({ active: true, calls: ["change 0.75 0.5"] });
      },
    },
    {
      id: "createMove.drag.no-size",
      says: "gives no position while the element has no width or no height",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        element.style.width = "0";
        mouse(element, "mousedown", inArea(0, 0.5));
        expect((await settled()).calls).toEqual(["start"]);
        Object.assign(element.style, { width: "200px", height: "0" });
        mouse(document, "mousemove", inArea(0.5, 0));
        expect((await settled()).calls).toEqual([]);
      },
    },
    {
      id: "createMove.touch.follows",
      says: "follows a finger, by the touch that changed, until touchend or touchcancel, and starts again at the next touch",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        for (const ending of ["touchend", "touchcancel"]) {
          touch(element, "touchstart", { changed: [inArea(0.25, 0.5)] });
          expect(await settled()).toEqual({ active: true, calls: ["start", "change 0.25 0.5"] });
          touch(element, "touchmove", {
            changed: [inArea(0.5, 0.25)],
            all: [inArea(0, 0), inArea(0.5, 0.25)],
          });
          expect((await settled()).calls).toEqual(["change 0.5 0.25"]);
          touch(element, ending, { changed: [inArea(0.5, 0.25)] });
          expect(await settled()).toEqual({ active: false, calls: ["end"] });
          touch(document, "touchmove", { changed: [inArea(0.75, 0.75)] });
          touch(element, ending, { changed: [] });
          expect(await settled()).toEqual({ active: false, calls: [] });
        }
      },
    },
    {
      id: "createMove.touch.keeps-the-page-still",
      says: "prevents the default of a touch that starts or moves a drag, when the browser lets it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = moving(env);
        const at = { changed: [inArea(0.5, 0.5)] };
        const prevented = [
          touch(document, "touchmove", at),
          touch(element, "touchstart", at),
          touch(element, "touchmove", at),
          touch(element, "touchstart", at, false),
          touch(element, "touchmove", at, false),
        ].map(({ defaultPrevented }) => defaultPrevented);
        expect(prevented).toEqual([false, true, true, false, false]);
      },
    },
    {
      id: "createMove.mouse.selects-nothing",
      says: "prevents the default of the press and of a text selection during the drag, and writes no style on the element",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        const style = element.getAttribute("style");
        expect(selectionStarts(document.body).defaultPrevented).toBe(false);
        expect(mouse(element, "mousedown", inArea(0.5, 0.5)).defaultPrevented).toBe(true);
        await settled();
        expect(selectionStarts(document.body).defaultPrevented).toBe(true);
        mouse(document, "mouseup");
        expect(selectionStarts(document.body).defaultPrevented).toBe(false);
        expect(element.getAttribute("style")).toBe(style);
      },
    },
    {
      id: "createMove.dir.rtl",
      says: "counts x from the right with dir rtl, and follows a change of dir during a drag",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [dir, setDir] = env.createSignal<"ltr" | "rtl">("rtl");
        const { element, settled } = moving(env, dir);
        mouse(element, "mousedown", inArea(0.25, 0.5));
        expect((await settled()).calls).toEqual(["start", "change 0.75 0.5"]);
        setDir("ltr");
        env.flush();
        mouse(document, "mousemove", inArea(0.25, 0.5));
        expect(await settled()).toEqual({ active: true, calls: ["change 0.25 0.5"] });
      },
    },
    {
      id: "createMove.dir.loading",
      says: "counts x from the left while dir loads, and by dir once it is there",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placedArea();
        const { calls, onChange, handlers } = recorded();
        const { ref } = env.mount(() =>
          env.library.createMove<HTMLElement>(onChange, handlers, later("rtl" as const)),
        );
        ref(element);
        env.flush();
        mouse(element, "mousedown", inArea(0.25, 0.5));
        mouse(document, "mouseup");
        await taskAfterFrame();
        expect(calls.splice(0)).toEqual(["start", "change 0.25 0.5", "end"]);
        await load();
        mouse(element, "mousedown", inArea(0.25, 0.5));
        mouse(document, "mouseup");
        await taskAfterFrame();
        expect(calls).toEqual(["start", "change 0.75 0.5", "end"]);
      },
    },
    {
      id: "createMove.handlers.shouldStart",
      says: "asks shouldStart with the press, and while it returns false leaves the press its default and calls nothing, before a drag, during one and with onScrubEnd still to come",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const element = placedArea();
        const { calls, onChange, handlers } = recorded();
        const asked: { events: string[]; answer: boolean } = { events: [], answer: false };
        const { ref, active } = env.mount(() =>
          env.library.createMove<HTMLElement>(onChange, {
            ...handlers,
            shouldStart: (event) => {
              asked.events.push(event.type);
              return asked.answer;
            },
          }),
        );
        ref(element);
        env.flush();
        const at = inArea(0.25, 0.5);
        const press = () => mouse(element, "mousedown", at).defaultPrevented;
        const finger = () => touch(element, "touchstart", { changed: [at] }).defaultPrevented;
        expect([press(), finger()]).toEqual([false, false]);
        mouse(document, "mousemove", inArea(0.5, 0.5));
        await taskAfterFrame();
        env.flush();
        expect({ active: active(), calls }).toEqual({ active: false, calls: [] });
        asked.answer = true;
        expect(press()).toBe(true);
        await taskAfterFrame();
        expect(calls.splice(0)).toEqual(["start", "change 0.25 0.5"]);
        asked.answer = false;
        expect(press()).toBe(false);
        await taskAfterFrame();
        expect(calls).toEqual([]);
        mouse(document, "mouseup");
        expect(press()).toBe(false);
        expect(calls).toEqual([]);
        await taskAfterFrame();
        expect(calls).toEqual(["end"]);
        expect(asked.events).toEqual([
          "mousedown",
          "touchstart",
          "mousedown",
          "mousedown",
          "mousedown",
        ]);
      },
    },
    {
      id: "createMove.handlers.shouldStart-removes",
      says: "starts no drag when shouldStart itself takes the element away",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const element = placedArea();
        const { calls, onChange, handlers } = recorded();
        const { ref, active } = env.mount(() =>
          env.library.createMove<HTMLElement>(onChange, {
            ...handlers,
            shouldStart: () => {
              ref(placedArea());
              env.flush();
              return true;
            },
          }),
        );
        ref(element);
        env.flush();
        mouse(element, "mousedown", inArea(0.5, 0.5));
        env.flush();
        expect(selectionStarts(document.body).defaultPrevented).toBe(false);
        await taskAfterFrame();
        expect({ active: active(), calls }).toEqual({ active: false, calls: [] });
      },
    },
    {
      id: "createMove.handlers.throw",
      says: "still ends the drag and calls onScrubEnd when a callback before it throws, and the window hears the error",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const element = placedArea();
        const calls: string[] = [];
        const { ref, active } = env.mount(() =>
          env.library.createMove<HTMLElement>(
            () => {
              throw new Error("change");
            },
            {
              onScrubStart: () => {
                throw new Error("start");
              },
              onScrubEnd: () => calls.push("end"),
            },
          ),
        );
        ref(element);
        env.flush();
        const errors = await errorsOnTheWindow(async () => {
          mouse(element, "mousedown", inArea(0.5, 0.5));
          mouse(document, "mouseup");
          await taskAfterFrame();
        });
        env.flush();
        expect({ active: active(), calls, errors }).toEqual({
          active: false,
          calls: ["end"],
          errors: ["Error: start", "Error: change"],
        });
      },
    },
    {
      id: "createMove.handlers.untracked",
      says: "lets a callback read signals when an effect sends the event",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [value] = env.createSignal(8);
        const read: number[] = [];
        const element = placedArea();
        const tell = () => read.push(value());
        const { ref } = env.mount(() =>
          env.library.createMove<HTMLElement>(tell, {
            shouldStart: () => tell() > 0,
            onScrubStart: tell,
          }),
        );
        ref(element);
        env.flush();
        calledFromAnEffect(env, () => {
          mouse(element, "mousedown", inArea(0.5, 0.5));
          mouse(document, "mouseup");
        });
        expect(read).toEqual([8, 8, 8]);
        await taskAfterFrame();
      },
    },
    {
      id: "createMove.handlers.latest",
      says: "calls the handlers that the options hold when it calls them, also during a drag",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const element = placedArea();
        const calls: string[] = [];
        const named = (name: string): MoveHandlers => ({
          onScrubStart: () => calls.push(`${name} start`),
          onScrubEnd: () => calls.push(`${name} end`),
        });
        const handlers = named("first");
        const { ref } = mount(() => library.createMove<HTMLElement>(() => undefined, handlers));
        ref(element);
        flush();
        Object.assign(handlers, named("second"));
        mouse(element, "mousedown", inArea(0.5, 0.5));
        Object.assign(handlers, named("third"));
        mouse(document, "mouseup");
        await taskAfterFrame();
        expect(calls).toEqual(["second start", "third end"]);
      },
    },
    {
      id: "createMove.handlers.none",
      says: "needs no handlers",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const element = placedArea();
        const seen: MovePosition[] = [];
        const { ref } = mount(() => library.createMove<HTMLElement>((at) => seen.push(at)));
        ref(element);
        flush();
        mouse(element, "mousedown", inArea(0.5, 0.5));
        mouse(document, "mouseup");
        await taskAfterFrame();
        expect(seen).toEqual([{ x: 0.5, y: 0.5 }]);
      },
    },
    {
      id: "createMove.events.stopped",
      says: "hears a press and a move that a widget stopped",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, settled } = moving(env);
        const inner = document.createElement("span");
        element.append(inner);
        stopsPropagation(inner, ["mousedown", "mousemove", "mouseup"]);
        mouse(inner, "mousedown", inArea(0.25, 0.5));
        await settled();
        mouse(inner, "mousemove", inArea(0.5, 0.5));
        expect(await settled()).toEqual({ active: true, calls: ["change 0.5 0.5"] });
        mouse(inner, "mouseup");
        expect(await settled()).toEqual({ active: false, calls: ["end"] });
      },
    },
    {
      id: "createMove.ref.moves",
      says: "ends the drag when its ref moves to another element, and then starts one on that element alone",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, ref, settled } = moving(env);
        const second = placedArea();
        mouse(element, "mousedown", inArea(0.5, 0.5));
        await settled();
        ref(second);
        env.flush();
        expect(await settled()).toEqual({ active: false, calls: ["end"] });
        mouse(element, "mousedown", inArea(0.5, 0.5));
        expect(await settled()).toEqual({ active: false, calls: [] });
        mouse(second, "mousedown", inArea(0.5, 0.5));
        expect(await settled()).toEqual({ active: true, calls: ["start", "change 0.5 0.5"] });
      },
    },
    {
      id: "createMove.ref.element-removed",
      says: "ends the drag and calls onScrubEnd once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, onChange, handlers } = recorded();
        const create = () => env.library.createMove<HTMLElement>(onChange, handlers);
        await letsGoOfADrag(env, create, calls, ["end"]);
      },
    },
    {
      id: "createMove.lifecycle.dispose",
      says: "calls nothing once its owner is disposed, a waiting frame and a touchcancel included",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, onChange, handlers } = recorded();
        const create = () => env.library.createMove<HTMLElement>(onChange, handlers);
        await callsNothingOnceDisposed(env, create, calls);
        touch(document, "touchcancel", { changed: [] });
        await nextFrame();
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createMove.lifecycle.rerun",
      says: "calls nothing when the computation it was called in runs again, during a drag and just after a release",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, onChange, handlers } = recorded();
        const create = () => env.library.createMove<HTMLElement>(onChange, handlers);
        await callsNothingOnceRerun(env, create, calls);
      },
    },
    {
      id: "createMove.lifecycle.disposing",
      says: "calls nothing for a press while its owner is being disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, onChange, handlers } = recorded();
        const create = () => env.library.createMove<HTMLElement>(onChange, handlers);
        await hearsNoPressWhileDisposing(env, create, calls);
      },
    },
    {
      id: "createMove.clamp.position",
      says: "clampMovePosition keeps x and y between 0 and 1",
      status: "holds",
      env: "browser",
      check: ({ library }) => {
        expect(library.clampMovePosition({ x: -0.5, y: 1.5 })).toEqual({ x: 0, y: 1 });
        expect(library.clampMovePosition({ x: 0.25, y: 0.75 })).toEqual({ x: 0.25, y: 0.75 });
      },
    },
    {
      id: "createMove.server.initial-value",
      says: "is not active on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          see(env.library.createMove(() => undefined).active());
        });
        expect(read).toEqual({ touched: [], seen: [false] });
      },
    },
  ],
};

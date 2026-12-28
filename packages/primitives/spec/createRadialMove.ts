import { createMemo } from "solid-js";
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
  optionsThatLoad,
  placedArea,
  selectionStarts,
  stopsPropagation,
  taskAfterFrame,
  touch,
} from "#/spec/pointer.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { RadialMoveOptions } from "#/src/index.ts";

const top = inArea(0.5, 0);
const right = inArea(1, 0.5);
const bottom = inArea(0.5, 1);
const left = inArea(0, 0.5);

function recorded(): { calls: string[]; options: RadialMoveOptions } {
  const calls: string[] = [];
  return {
    calls,
    options: {
      onChangeEnd: (value) => calls.push(`changeEnd ${value}`),
      onScrubStart: () => calls.push("start"),
      onScrubEnd: () => calls.push("end"),
    },
  };
}

function turning(
  { library, mount, flush }: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  step?: RadialMoveOptions["step"],
) {
  const element = placedArea();
  const { calls, options } = recorded();
  const { ref, active } = mount(() =>
    library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`), {
      ...options,
      step,
    }),
  );
  ref(element);
  flush();
  const seen = () => {
    flush();
    return { active: active(), calls: calls.splice(0) };
  };
  return { element, ref, seen };
}

export const createRadialMoveSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createRadialMove.angle.clockwise-from-the-top",
      says: "gives 0 at the top, 90 at the right, 180 at the bottom and 270 at the left of the element's centre",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        mouse(element, "mousedown", top);
        for (const place of [right, bottom, left, top]) mouse(document, "mousemove", place);
        expect(seen().calls).toEqual([
          "start",
          "change 0",
          "change 90",
          "change 180",
          "change 270",
          "change 0",
        ]);
      },
    },
    {
      id: "createRadialMove.drag.start-to-end",
      says: "calls onScrubStart and onChange at the press, onChange on each move, and onChange, onChangeEnd and onScrubEnd at the release, and then hears no move until the next press",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        mouse(element, "mousedown", right);
        expect(seen()).toEqual({ active: true, calls: ["start", "change 90"] });
        mouse(document, "mousemove", bottom);
        expect(seen()).toEqual({ active: true, calls: ["change 180"] });
        mouse(document, "mouseup", left);
        expect(seen()).toEqual({
          active: false,
          calls: ["change 270", "changeEnd 270", "end"],
        });
        mouse(document, "mousemove", right);
        mouse(document, "mouseup", right);
        expect(seen()).toEqual({ active: false, calls: [] });
        mouse(element, "mousedown", bottom);
        expect(seen()).toEqual({ active: true, calls: ["start", "change 180"] });
      },
    },
    {
      id: "createRadialMove.drag.pressed-again",
      says: "calls onScrubStart once for one drag, when a second button goes down during it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        mouse(element, "mousedown", right);
        seen();
        mouse(element, "mousedown", bottom);
        expect(seen()).toEqual({ active: true, calls: ["change 180"] });
      },
    },
    {
      id: "createRadialMove.drag.selects-nothing",
      says: "prevents a text selection during the drag, leaves the press its default, so focus moves, and writes no style on the element",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = turning(env);
        const style = element.getAttribute("style");
        expect(selectionStarts(document.body).defaultPrevented).toBe(false);
        expect(mouse(element, "mousedown", right).defaultPrevented).toBe(false);
        expect(selectionStarts(document.body).defaultPrevented).toBe(true);
        mouse(document, "mouseup", right);
        expect(selectionStarts(document.body).defaultPrevented).toBe(false);
        expect(element.getAttribute("style")).toBe(style);
      },
    },
    {
      id: "createRadialMove.touch.follows",
      says: "follows the first finger that is down until a finger lifts, and gives the angle of the lifted one",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        touch(element, "touchstart", { changed: [right] });
        expect(seen()).toEqual({ active: true, calls: ["start", "change 90"] });
        touch(element, "touchmove", { changed: [left], all: [bottom, left] });
        expect(seen().calls).toEqual(["change 180"]);
        touch(element, "touchend", { changed: [left], all: [bottom] });
        expect(seen()).toEqual({
          active: false,
          calls: ["change 270", "changeEnd 270", "end"],
        });
      },
    },
    {
      id: "createRadialMove.touch.keeps-the-page-still",
      says: "prevents the default of a touch that starts or moves a drag, when the browser lets it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element } = turning(env);
        const at = { changed: [right] };
        const prevented = [
          touch(document, "touchmove", at),
          touch(element, "touchstart", at),
          touch(element, "touchmove", at),
          touch(element, "touchmove", at, false),
        ].map(({ defaultPrevented }) => defaultPrevented);
        expect(prevented).toEqual([false, true, true, false]);
      },
    },
    {
      id: "createRadialMove.touch.cancelled",
      says: "ends the drag with the last value when the browser cancels the touch",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        touch(element, "touchstart", { changed: [right] });
        seen();
        touch(element, "touchcancel", { changed: [left], all: [] });
        expect(seen()).toEqual({ active: false, calls: ["changeEnd 90", "end"] });
      },
    },
    {
      id: "createRadialMove.step.live",
      says: "rounds to step, 0.01 by default, follows a change of it, and takes 0 for 1",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [step, setStep] = env.createSignal<number | undefined>(undefined);
        const { element, seen } = turning(env, step);
        const near = inArea(0.75, 0.25);
        const values = [undefined, 30, 0].map((next) => {
          setStep(next);
          env.flush();
          mouse(element, "mousedown", near);
          mouse(document, "mouseup", near);
          return seen().calls.at(-2);
        });
        expect(values).toEqual(["changeEnd 63.43", "changeEnd 60", "changeEnd 63"]);
      },
    },
    {
      id: "createRadialMove.step.loading",
      says: "rounds to 0.01 while step loads, and to step once it is there, and calls every callback both times",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placedArea();
        const { calls, options } = recorded();
        const { ref } = env.mount(() =>
          env.library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`), {
            ...options,
            step: later(30),
          }),
        );
        ref(element);
        env.flush();
        const near = inArea(0.75, 0.25);
        const dragged = () => {
          mouse(element, "mousedown", near);
          mouse(document, "mouseup", near);
          return calls.splice(0);
        };
        const told = (value: number) => [
          "start",
          `change ${value}`,
          `change ${value}`,
          `changeEnd ${value}`,
          "end",
        ];
        expect(dragged()).toEqual(told(63.43));
        await load();
        expect(dragged()).toEqual(told(60));
      },
    },
    {
      id: "createRadialMove.step.failing",
      says: "calls onChangeEnd only with a value of this drag, so not at all while step fails, and still calls onScrubEnd",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const [fails, setFails] = env.createSignal(false);
        const failingSteps = {
          thrown: () => () => {
            if (fails()) throw new Error("step");
            return 1;
          },
          rejected: () => createMemo(() => Promise.reject<number>(new Error("step"))),
        };
        for (const [name, stepOf] of Object.entries(failingSteps)) {
          const element = placedArea();
          const { calls, options } = recorded();
          const { ref } = env.mount(() =>
            env.library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`), {
              ...options,
              step: stepOf(),
            }),
          );
          ref(element);
          env.flush();
          await taskAfterFrame();
          if (name === "thrown") {
            mouse(element, "mousedown", right);
            mouse(document, "mouseup", right);
            expect(calls.splice(0)).toEqual([
              "start",
              "change 90",
              "change 90",
              "changeEnd 90",
              "end",
            ]);
          }
          setFails(true);
          env.flush();
          const errors = await errorsOnTheWindow(() => {
            mouse(element, "mousedown", bottom);
            mouse(document, "mouseup", bottom);
          });
          expect([name, errors, calls]).toEqual([
            name,
            ["Error: step", "Error: step"],
            ["start", "end"],
          ]);
        }
      },
    },
    {
      id: "createRadialMove.options.shouldStart",
      says: "asks shouldStart with the press, and while it returns false leaves a touch its default and calls nothing, before a drag and during one",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placedArea();
        const { calls, options } = recorded();
        const asked: { events: string[]; answer: boolean } = { events: [], answer: false };
        const { ref, active } = env.mount(() =>
          env.library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`), {
            ...options,
            shouldStart: (event) => {
              asked.events.push(event.type);
              return asked.answer;
            },
          }),
        );
        ref(element);
        env.flush();
        const finger = () => touch(element, "touchstart", { changed: [right] }).defaultPrevented;
        mouse(element, "mousedown", right);
        expect(finger()).toBe(false);
        mouse(document, "mousemove", bottom);
        env.flush();
        expect({ active: active(), calls }).toEqual({ active: false, calls: [] });
        asked.answer = true;
        expect(finger()).toBe(true);
        expect(calls.splice(0)).toEqual(["start", "change 90"]);
        asked.answer = false;
        mouse(element, "mousedown", bottom);
        expect(calls).toEqual([]);
        expect(asked.events).toEqual(["mousedown", "touchstart", "touchstart", "mousedown"]);
      },
    },
    {
      id: "createRadialMove.options.throw",
      says: "still calls onChangeEnd and onScrubEnd at the release when a callback before them throws, and the window hears every error",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const element = placedArea();
        const calls: string[] = [];
        const throwing = (name: string) => (value?: number) => {
          calls.push(value === undefined ? name : `${name} ${value}`);
          throw new Error(name);
        };
        const { ref, active } = env.mount(() =>
          env.library.createRadialMove<HTMLElement>(throwing("change"), {
            onScrubStart: throwing("start"),
            onChangeEnd: throwing("changeEnd"),
            onScrubEnd: throwing("end"),
          }),
        );
        ref(element);
        env.flush();
        const heardOf = async (run: () => void) => {
          const errors = await errorsOnTheWindow(run);
          env.flush();
          return { active: active(), calls: calls.splice(0), errors: errors.toSorted() };
        };
        expect(await heardOf(() => mouse(element, "mousedown", right))).toEqual({
          active: true,
          calls: ["start", "change 90"],
          errors: ["Error: change", "Error: start"],
        });
        expect(await heardOf(() => mouse(document, "mouseup", bottom))).toEqual({
          active: false,
          calls: ["change 180", "changeEnd 180", "end"],
          errors: ["Error: change", "Error: changeEnd", "Error: end"],
        });
      },
    },
    {
      id: "createRadialMove.options.untracked",
      says: "lets a callback read signals when an effect sends the event",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [value] = env.createSignal(8);
        const read: number[] = [];
        const element = placedArea();
        const tell = () => read.push(value());
        const { ref } = env.mount(() =>
          env.library.createRadialMove<HTMLElement>(tell, {
            shouldStart: () => tell() > 0,
            onScrubStart: tell,
            onChangeEnd: tell,
            onScrubEnd: tell,
          }),
        );
        ref(element);
        env.flush();
        calledFromAnEffect(env, () => {
          mouse(element, "mousedown", right);
          mouse(document, "mouseup", right);
        });
        expect(read).toEqual([8, 8, 8, 8, 8, 8]);
      },
    },
    {
      id: "createRadialMove.options.latest",
      says: "calls the callbacks that the options hold when it calls them, and needs no options",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [element, plain] = [placedArea(), placedArea()];
        const calls: string[] = [];
        const named = (name: string): RadialMoveOptions => ({
          onScrubStart: () => calls.push(`${name} start`),
          onScrubEnd: () => calls.push(`${name} end`),
        });
        const options = named("first");
        const [{ ref }, bare] = mount(() => [
          library.createRadialMove<HTMLElement>(() => undefined, options),
          library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`)),
        ]);
        ref(element);
        bare.ref(plain);
        flush();
        Object.assign(options, named("second"));
        mouse(element, "mousedown", right);
        Object.assign(options, named("third"));
        mouse(document, "mouseup", right);
        mouse(plain, "mousedown", right);
        mouse(document, "mouseup", right);
        expect(calls).toEqual(["second start", "third end", "change 90", "change 90"]);
      },
    },
    {
      id: "createRadialMove.events.stopped",
      says: "hears a press and a move that a widget stopped",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, seen } = turning(env);
        const inner = document.createElement("span");
        element.append(inner);
        stopsPropagation(inner, ["mousedown", "mousemove"]);
        mouse(inner, "mousedown", right);
        mouse(inner, "mousemove", bottom);
        expect(seen()).toEqual({ active: true, calls: ["start", "change 90", "change 180"] });
      },
    },
    {
      id: "createRadialMove.ref.moves",
      says: "ends the drag when its ref moves to another element, and then starts one on that element alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, seen } = turning(env);
        const second = placedArea();
        mouse(element, "mousedown", right);
        seen();
        ref(second);
        env.flush();
        expect(seen()).toEqual({ active: false, calls: ["changeEnd 90", "end"] });
        mouse(element, "mousedown", right);
        expect(seen()).toEqual({ active: false, calls: [] });
        mouse(second, "mousedown", bottom);
        expect(seen()).toEqual({ active: true, calls: ["start", "change 180"] });
      },
    },
    {
      id: "createRadialMove.ref.element-removed",
      says: "ends the drag with the last value once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, options } = recorded();
        const create = () =>
          env.library.createRadialMove<HTMLElement>((value) => calls.push(`change ${value}`), {
            ...options,
            step: 5,
          });
        await letsGoOfADrag(env, create, calls, ["changeEnd 0", "end"]);
      },
    },
    {
      id: "createRadialMove.lifecycle.dispose",
      says: "calls nothing once its owner is disposed during a drag",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, options } = recorded();
        const create = () =>
          env.library.createRadialMove<HTMLElement>(
            (value) => calls.push(`change ${value}`),
            options,
          );
        await callsNothingOnceDisposed(env, create, calls);
      },
    },
    {
      id: "createRadialMove.lifecycle.rerun",
      says: "calls nothing when the computation it was called in runs again, during a drag and just after a release",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, options } = recorded();
        const create = () =>
          env.library.createRadialMove<HTMLElement>(() => calls.push("change"), options);
        await callsNothingOnceRerun(env, create, calls);
      },
    },
    {
      id: "createRadialMove.lifecycle.disposing",
      says: "reads no option and calls nothing for a press while its owner is being disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { calls, options } = recorded();
        const create = () =>
          env.library.createRadialMove<HTMLElement>(() => calls.push("change"), {
            ...options,
            get step() {
              calls.push("step");
              return 1;
            },
          });
        await hearsNoPressWhileDisposing(env, create, calls);
      },
    },
    {
      id: "createRadialMove.normalize.nearest",
      says: "normalizeRadialValue rounds an angle to the nearest multiple of the step",
      status: "holds",
      env: "browser",
      check: ({ library: { normalizeRadialValue } }) => {
        expect(normalizeRadialValue(10.2, 1)).toBe(10);
        expect(normalizeRadialValue(10.6, 1)).toBe(11);
        expect(normalizeRadialValue(31, 30)).toBe(30);
        expect(normalizeRadialValue(46, 30)).toBe(60);
        expect(normalizeRadialValue(90, 1)).toBe(90);
      },
    },
    {
      id: "createRadialMove.normalize.full-turn",
      says: "normalizeRadialValue gives 0 for 360, for what rounds to it, and for an angle as near to 360 as to the multiple below",
      status: "holds",
      env: "browser",
      check: ({ library: { normalizeRadialValue } }) => {
        const zeros = [
          [360, 1],
          [359.6, 1],
          [350, 30],
          [0, 30],
          [356, 50],
          [355, 50],
        ] as const;
        for (const [degree, step] of zeros) expect(normalizeRadialValue(degree, step)).toBe(0);
        expect(normalizeRadialValue(354, 50)).toBe(350);
      },
    },
    {
      id: "createRadialMove.normalize.decimal-step",
      says: "normalizeRadialValue keeps the decimals of the step, and no rounding error",
      status: "holds",
      env: "browser",
      check: ({ library: { normalizeRadialValue } }) => {
        expect(normalizeRadialValue(0.2 + 0.1, 0.1)).toBe(0.3);
        expect(normalizeRadialValue(10.24, 0.1)).toBe(10.2);
        expect(normalizeRadialValue(359.96, 0.1)).toBe(0);
        expect(normalizeRadialValue(0.07, 0.01)).toBe(0.07);
        expect(normalizeRadialValue(12.4, 0.5)).toBe(12.5);
        expect(normalizeRadialValue(1.26, 0.25)).toBe(1.25);
      },
    },
    {
      id: "createRadialMove.normalize.uneven-step",
      says: "normalizeRadialValue takes a step that does not divide 360",
      status: "holds",
      env: "browser",
      check: ({ library: { normalizeRadialValue } }) => {
        const turned = [10, 11, 357, 359, 360].map((degree) => normalizeRadialValue(degree, 7));
        expect(turned).toEqual([7, 14, 357, 0, 0]);
      },
    },
    {
      id: "createRadialMove.normalize.out-of-range",
      says: "normalizeRadialValue takes an angle below 0 for 0 and one above 360 for 360",
      status: "holds",
      env: "browser",
      check: ({ library: { normalizeRadialValue } }) => {
        expect([normalizeRadialValue(-20, 10), normalizeRadialValue(400, 10)]).toEqual([0, 0]);
      },
    },
    {
      id: "createRadialMove.server.initial-value",
      says: "is not active on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          see(env.library.createRadialMove(() => undefined).active());
        });
        expect(read).toEqual({ touched: [], seen: [false] });
      },
    },
  ],
};

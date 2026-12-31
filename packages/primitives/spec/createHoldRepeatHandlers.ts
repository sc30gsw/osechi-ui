import { expect, onTestFinished } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  childOf,
  mouse,
  optionsThatLoad,
  placed,
  pointerAt,
  touch,
  withHeldTimers,
} from "#/spec/gestures.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { HoldRepeatHandlersOptions, HoldRepeatHandlersReturn } from "#/src/index.ts";

type Holdable = HoldRepeatHandlersReturn<Element> & {
  readonly element: HTMLElement;
  readonly calls: string[];
  readonly passes: (milliseconds: number) => void;
  readonly waiting: () => number;
  readonly leave: () => void;
};

const repeats = { delay: 10, interval: 10 };

function holdable(
  { library, mount, flush, replaced }: PrimitiveBrowserEnv,
  options: HoldRepeatHandlersOptions,
  run: (held: Holdable) => void,
): void {
  withHeldTimers(replaced, (passes, waiting) => {
    const element = placed({}, "button");
    const calls: string[] = [];
    const hold = mount(() =>
      library.createHoldRepeatHandlers(() => calls.push("run"), {
        onStart: () => calls.push("start"),
        onStop: () => calls.push("stop"),
        ...options,
      }),
    );
    const leave = branch(() => hold.ref(element));
    flush();
    run({ ...hold, element, calls, passes, waiting, leave });
  });
}

function key(
  target: Element,
  type: "keydown" | "keyup",
  name: string,
  repeat = false,
  code = name,
): KeyboardEvent {
  const event = new KeyboardEvent(type, {
    key: name,
    code,
    repeat,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

function clockOf({ replaced }: PrimitiveBrowserEnv): (milliseconds: number) => void {
  const clock = { now: 1_000_000 };
  onTestFinished(replaced(Date, "now", () => clock.now));
  return (milliseconds) => {
    clock.now += milliseconds;
  };
}

export const createHoldRepeatHandlersSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createHoldRepeatHandlers.pointer.hold",
      says: "runs the callback at pointerdown and repeats until pointerup, by default",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, repeats, ({ element, calls, passes }) => {
          pointerAt(element, "pointerdown");
          passes(10);
          passes(10);
          pointerAt(element, "pointerup");
          passes(1000);
          expect(calls).toEqual(["start", "run", "run", "run", "stop"]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.pointer.ends",
      says: "stops when the pointer leaves the element or is cancelled, and not when it leaves a child of it",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const end of ["pointerleave", "pointercancel"]) {
          holdable(env, repeats, ({ element, calls, waiting }) => {
            const icon = childOf(element, "span");
            pointerAt(icon, "pointerdown");
            pointerAt(icon, "pointerleave", [0, 0], { bubbles: false });
            expect(waiting()).toBe(1);
            pointerAt(element, end, [0, 0], { bubbles: end === "pointercancel" });
            expect([calls, waiting()]).toEqual([["start", "run", "stop"], 0]);
          });
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.events.unlisted",
      says: "hears no input that events does not list: neither the mouse nor a finger nor a key by default",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, repeats, ({ element, calls }) => {
          mouse(element, "mousedown");
          touch(element, "touchstart");
          key(element, "keydown", "Enter");
          expect(calls).toEqual([]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.events.pointer-covers",
      says: "with pointer listed beside mouse and touch, one press starts one hold, for the pointer covers them",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(
          env,
          { ...repeats, events: ["mouse", "pointer", "touch"] },
          ({ element, calls }) => {
            pointerAt(element, "pointerdown");
            mouse(element, "mousedown");
            touch(element, "touchstart");
            pointerAt(element, "pointerup");
            expect(calls).toEqual(["start", "run", "stop"]);
          },
        ),
    },
    {
      id: "createHoldRepeatHandlers.mouse.hold",
      says: "with mouse, starts at mousedown and stops at mouseup or mouseleave",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const end of ["mouseup", "mouseleave"]) {
          holdable(env, { ...repeats, events: ["mouse"] }, ({ element, calls, passes }) => {
            mouse(element, "mousedown");
            passes(10);
            mouse(element, end);
            passes(1000);
            expect(calls).toEqual(["start", "run", "run", "stop"]);
          });
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.touch.hold",
      says: "with touch, starts at touchstart and stops at touchend or touchcancel, and leaves touchstart its default",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const end of ["touchend", "touchcancel"]) {
          holdable(env, { ...repeats, events: ["touch"] }, ({ element, calls, passes }) => {
            const { defaultPrevented } = touch(element, "touchstart");
            passes(10);
            touch(element, end, [], [[0, 0]]);
            passes(1000);
            expect([calls, defaultPrevented]).toEqual([["start", "run", "run", "stop"], false]);
          });
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.touch.then-mouse",
      says: "with mouse and touch, the mouse events a browser sends within 500 milliseconds of a tap start nothing, and a later press does",
      status: "holds",
      env: "browser",
      check: (env) => {
        const later = clockOf(env);
        holdable(env, { events: ["mouse", "touch"] }, ({ element, calls }) => {
          touch(element, "touchstart");
          touch(element, "touchend", [], [[0, 0]]);
          later(499);
          mouse(element, "mousedown");
          mouse(element, "mouseup");
          expect(calls).toEqual(["start", "run", "stop"]);
          later(1);
          mouse(element, "mousedown");
          expect(calls).toEqual(["start", "run", "stop", "start", "run"]);
        });
      },
    },
    {
      id: "createHoldRepeatHandlers.touch.then-mouse-elsewhere",
      says: "the mouse events after a tap start nothing either when the tap changed events or moved the ref to another element",
      status: "holds",
      env: "browser",
      check: (env) => {
        clockOf(env);
        const [events, setEvents] = env.createSignal<readonly ("mouse" | "touch")[]>([
          "mouse",
          "touch",
        ]);
        holdable(env, { events }, ({ element, calls, ref }) => {
          touch(element, "touchstart");
          touch(element, "touchend", [], [[0, 0]]);
          setEvents(["mouse"]);
          env.flush();
          mouse(element, "mousedown");
          const other = placed({}, "button");
          ref(other);
          env.flush();
          mouse(other, "mousedown");
          expect(calls).toEqual(["start", "run", "stop"]);
        });
      },
    },
    {
      id: "createHoldRepeatHandlers.keyboard.hold",
      says: "with keyboard, starts once at keydown whatever the keyboard repeats, and stops at keyup or when focus leaves",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const end of ["keyup", "blur"]) {
          holdable(env, { ...repeats, events: ["keyboard"] }, ({ element, calls, passes }) => {
            element.focus();
            key(element, "keydown", "Enter");
            expect(key(element, "keydown", "Enter", true).defaultPrevented).toBe(true);
            passes(10);
            if (end === "keyup") key(element, "keyup", "Enter");
            else element.blur();
            passes(1000);
            expect(calls).toEqual(["start", "run", "run", "stop"]);
          });
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.keyboard.keys",
      says: "with keys, only a listed key starts a hold, loses its default and ends it",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, { events: ["keyboard"], keys: ["ArrowUp"] }, ({ element, calls }) => {
          expect(key(element, "keydown", "ArrowDown").defaultPrevented).toBe(false);
          expect(calls).toEqual([]);
          expect(key(element, "keydown", "ArrowUp").defaultPrevented).toBe(true);
          key(element, "keyup", "ArrowDown");
          expect(calls).toEqual(["start", "run"]);
          key(element, "keyup", "ArrowUp");
          expect(calls).toEqual(["start", "run", "stop"]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.keyboard.same-key-ends",
      says: "the key that started a hold ends it, also when Shift gave it another name or keys no longer lists it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [keys, setKeys] = env.createSignal(["a"]);
        holdable(env, { ...repeats, events: ["keyboard"], keys }, ({ element, calls, waiting }) => {
          key(element, "keydown", "a", false, "KeyA");
          key(element, "keyup", "A", false, "KeyA");
          expect([calls, waiting()]).toEqual([["start", "run", "stop"], 0]);
          key(element, "keydown", "a", false, "KeyA");
          setKeys(["b"]);
          env.flush();
          key(element, "keyup", "a", false, "KeyA");
          expect(waiting()).toBe(0);
        });
      },
    },
    {
      id: "createHoldRepeatHandlers.keyboard.rollover",
      says: "a second key takes over the hold, so the first one going up leaves it, and no key goes up unheard after code starts one",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, { ...repeats, events: ["keyboard"] }, ({ element, start, waiting }) => {
          key(element, "keydown", "ArrowUp");
          key(element, "keydown", "ArrowDown");
          key(element, "keyup", "ArrowUp");
          expect(waiting()).toBe(1);
          key(element, "keyup", "ArrowDown");
          expect(waiting()).toBe(0);
          start();
          key(element, "keyup", "Enter");
          expect(waiting()).toBe(0);
        }),
    },
    {
      id: "createHoldRepeatHandlers.keyboard.meta-ends",
      says: "Meta going up ends a hold that a key started, and no other one, for macOS tells no page that a key went up while Command is down",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const keys of [undefined, ["ArrowUp"]]) {
          holdable(env, { ...repeats, events: ["keyboard"], keys }, ({ element, waiting }) => {
            key(element, "keydown", "Meta");
            key(element, "keydown", "ArrowUp");
            key(element, "keyup", "Meta");
            expect(waiting()).toBe(0);
          });
        }
        const both = { ...repeats, events: ["pointer", "keyboard"] } as const;
        holdable(env, both, ({ element, waiting }) => {
          key(element, "keydown", "Enter");
          pointerAt(element, "pointerdown");
          key(element, "keyup", "Meta");
          expect(waiting()).toBe(1);
        });
      },
    },
    {
      id: "createHoldRepeatHandlers.keyboard.focus-leaves-a-child",
      says: "a hold ends when focus leaves the element from a child, and not when it moves between two children",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, { ...repeats, events: ["keyboard"] }, ({ element, calls, waiting }) => {
          const child = childOf(element, "span");
          const leavesFor = (relatedTarget: Element | null) =>
            child.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget }));
          key(child, "keydown", "Enter");
          leavesFor(childOf(element, "span"));
          expect(waiting()).toBe(1);
          leavesFor(document.body);
          expect([calls, waiting()]).toEqual([["start", "run", "stop"], 0]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.disabled.holds-nothing",
      says: "a press on a disabled button starts nothing, and a button disabled in a hold ends it at the next run",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, repeats, ({ element, calls, passes, waiting }) => {
          element.toggleAttribute("disabled", true);
          pointerAt(element, "pointerdown");
          expect(calls).toEqual([]);
          element.toggleAttribute("disabled", false);
          pointerAt(element, "pointerdown");
          element.toggleAttribute("disabled", true);
          passes(10);
          expect([calls, waiting()]).toEqual([["start", "run", "stop"], 0]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.keyboard.tab",
      says: "without keys, Tab starts nothing and keeps its default, so focus can leave the element",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, { events: ["keyboard"] }, ({ element, calls }) => {
          expect(key(element, "keydown", "Tab").defaultPrevented).toBe(false);
          expect(calls).toEqual([]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.prevent-default.off",
      says: "prevents the default of pointerdown, mousedown and keydown, and not with preventDefault off",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const preventDefault of [true, false]) {
          const presses = [
            { by: "pointer", press: (on: Element) => pointerAt(on, "pointerdown") },
            { by: "mouse", press: (on: Element) => mouse(on, "mousedown") },
            { by: "keyboard", press: (on: Element) => key(on, "keydown", "Enter") },
          ] as const;
          for (const { by, press } of presses) {
            holdable(env, { events: [by], preventDefault }, ({ element }) => {
              expect(press(element).defaultPrevented).toBe(preventDefault);
            });
          }
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.commands.from-code",
      says: "start and stop hold from code, and a release on the element ends a hold that code started",
      status: "holds",
      env: "browser",
      check: (env) =>
        holdable(env, repeats, ({ element, start, stop, calls, passes }) => {
          start();
          passes(10);
          stop();
          expect(calls).toEqual(["start", "run", "run", "stop"]);
          start();
          pointerAt(element, "pointerup");
          expect(calls).toEqual(["start", "run", "run", "stop", "start", "run", "stop"]);
        }),
    },
    {
      id: "createHoldRepeatHandlers.options.events-live",
      says: "a change of events ends a hold with no onStop, and the new inputs hold from then on",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [events, setEvents] = env.createSignal<readonly ("pointer" | "mouse")[]>(["pointer"]);
        holdable(env, { ...repeats, events }, ({ element, calls, waiting }) => {
          pointerAt(element, "pointerdown");
          setEvents(["mouse"]);
          env.flush();
          expect([calls, waiting()]).toEqual([["start", "run"], 0]);
          pointerAt(element, "pointerdown");
          mouse(element, "mousedown");
          expect(calls).toEqual(["start", "run", "start", "run"]);
        });
      },
    },
    {
      id: "createHoldRepeatHandlers.options.loading-keys",
      says: "no key starts a hold while keys is loading",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placed({}, "button");
        const calls: string[] = [];
        const { ref } = env.mount(() =>
          env.library.createHoldRepeatHandlers(() => calls.push("run"), {
            events: ["keyboard"],
            keys: later(["ArrowUp"]),
          }),
        );
        ref(element);
        env.flush();
        key(element, "keydown", "ArrowUp");
        expect(calls).toEqual([]);
        await load();
        key(element, "keydown", "ArrowUp");
        expect(calls).toEqual(["run"]);
      },
    },
    {
      id: "createHoldRepeatHandlers.lifecycle.leaves",
      says: "ends the hold with nothing more called when the element leaves the page or the owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const how of ["leave", "unmount"] as const) {
          holdable(env, repeats, ({ element, calls, passes, waiting, leave }) => {
            pointerAt(element, "pointerdown");
            if (how === "leave") {
              element.remove();
              leave();
            } else {
              env.unmount();
            }
            env.flush();
            passes(1000);
            expect([calls, waiting()]).toEqual([["start", "run"], 0]);
          });
        }
      },
    },
    {
      id: "createHoldRepeatHandlers.server.nothing",
      says: "does nothing on the server, and reads no browser resource there",
      status: "holds",
      env: "server",
      check: (env) => {
        const calls: string[] = [];
        const { touched } = readOnTheServer(env, () => {
          const { start, stop } = env.library.createHoldRepeatHandlers(() => calls.push("run"));
          start();
          stop();
        });
        expect([touched, calls]).toEqual([[], []]);
      },
    },
  ],
};

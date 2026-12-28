import { createEffect, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  childOf,
  mouse,
  nextReportedError,
  optionsThatLoad,
  placed,
  touch,
  withHeldTimers,
} from "#/spec/gestures.ts";
import type { LongPressOptions } from "#/src/index.ts";

type Pressed = {
  element: HTMLElement;
  calls: string[];
  passes: (milliseconds: number) => void;
  waiting: () => number;
  leave: () => void;
};

function pressable(
  { library, mount, flush, replaced }: PrimitiveBrowserEnv,
  options: LongPressOptions,
  run: (pressed: Pressed) => void,
): void {
  withHeldTimers(replaced, (passes, waiting) => {
    const element = placed({}, "button");
    const calls: string[] = [];
    const told = (name: string) => (event: Event) => calls.push(`${name} ${event.type}`);
    const ref = mount(() =>
      library.createLongPress(told("press"), {
        onStart: told("start"),
        onFinish: told("finish"),
        onCancel: told("cancel"),
        ...options,
      }),
    );
    const leave = branch(() => ref(element));
    flush();
    run({ element, calls, passes, waiting, leave });
  });
}

export const createLongPressSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createLongPress.threshold.default",
      says: "calls the handler once the mouse has been down for 400 milliseconds, and not before",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(399);
          expect(calls).toEqual(["start mousedown"]);
          passes(1);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
          passes(1000);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.threshold.custom",
      says: "waits for the threshold it is given",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { threshold: 800 }, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(799);
          expect(calls).toEqual(["start mousedown"]);
          passes(1);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.release.before-threshold",
      says: "calls onCancel and never the handler when the mouse goes up before the threshold",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(200);
          mouse(element, "mouseup");
          passes(1000);
          expect(calls).toEqual(["start mousedown", "cancel mouseup"]);
        }),
    },
    {
      id: "createLongPress.release.after-threshold",
      says: "calls onFinish and not onCancel when the mouse goes up after a long press",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(400);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown", "press mousedown", "finish mouseup"]);
        }),
    },
    {
      id: "createLongPress.release.leaves",
      says: "cancels the press when the mouse leaves the element, and a release later calls nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(200);
          mouse(element, "mouseleave");
          passes(1000);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown", "cancel mouseleave"]);
        }),
    },
    {
      id: "createLongPress.release.leaves-a-child",
      says: "keeps the press while the mouse moves off a child inside the element",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          const icon = childOf(element, "span");
          mouse(icon, "mousedown");
          mouse(icon, "mouseleave");
          passes(400);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.release.without-a-press",
      says: "calls nothing for an end with no press before it",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: 0 }, ({ element, calls }) => {
          mouse(element, "mouseup");
          mouse(element, "mousemove", [40, 0]);
          mouse(element, "mouseleave");
          touch(element, "touchend", [], [[0, 0]]);
          expect(calls).toEqual([]);
        }),
    },
    {
      id: "createLongPress.press.again",
      says: "calls the handler for each long press, one after the other",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          for (const press of ["first", "second"]) {
            calls.length = 0;
            mouse(element, "mousedown");
            passes(400);
            mouse(element, "mouseup");
            expect([press, ...calls]).toEqual([
              press,
              "start mousedown",
              "press mousedown",
              "finish mouseup",
            ]);
          }
        }),
    },
    {
      id: "createLongPress.press.after-a-cancelled-one",
      says: "waits the whole threshold again for a press that follows a cancelled one",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(200);
          mouse(element, "mouseup");
          mouse(element, "mousedown");
          passes(399);
          expect(calls).toEqual(["start mousedown", "cancel mouseup", "start mousedown"]);
          passes(1);
          expect(calls.at(-1)).toBe("press mousedown");
        }),
    },
    {
      id: "createLongPress.press.second-button",
      says: "keeps one press at its first threshold when another mouse button goes down",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes, waiting }) => {
          mouse(element, "mousedown");
          passes(200);
          mouse(element, "mousedown", [0, 0], 2);
          expect(waiting()).toBe(1);
          passes(200);
          passes(1000);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.press.any-button",
      says: "starts with any mouse button",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          mouse(element, "mousedown", [0, 0], 2);
          passes(400);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.touch.press",
      says: "calls the handler for a finger held for the threshold, and onFinish when it lifts",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          touch(element, "touchstart");
          passes(400);
          touch(element, "touchend", [], [[0, 0]]);
          expect(calls).toEqual(["start touchstart", "press touchstart", "finish touchend"]);
        }),
    },
    {
      id: "createLongPress.touch.ends-early",
      says: "calls onCancel when the finger lifts or the browser takes the touch before the threshold",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          for (const end of ["touchend", "touchcancel"]) {
            calls.length = 0;
            touch(element, "touchstart");
            passes(200);
            touch(element, end, [], [[0, 0]]);
            passes(1000);
            expect(calls).toEqual(["start touchstart", `cancel ${end}`]);
          }
        }),
    },
    {
      id: "createLongPress.touch.second-finger",
      says: "starts no second press for a second finger, and leaves no timer once disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes, waiting }) => {
          touch(element, "touchstart");
          passes(200);
          touch(element, "touchstart", [
            [0, 0],
            [9, 9],
          ]);
          expect(waiting()).toBe(1);
          env.unmount();
          expect(waiting()).toBe(0);
          passes(1000);
          expect(calls).toEqual(["start touchstart"]);
        }),
    },
    {
      id: "createLongPress.touch.second-finger-ends-it",
      says: "ends the press, with onCancel once and no timer left, when either of two fingers lifts",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes, waiting }) => {
          for (const end of ["touchend", "touchcancel"]) {
            calls.length = 0;
            touch(element, "touchstart");
            passes(200);
            touch(element, "touchstart", [
              [0, 0],
              [9, 9],
            ]);
            touch(element, end, [[0, 0]], [[9, 9]]);
            expect(waiting()).toBe(0);
            passes(1000);
            expect(calls).toEqual(["start touchstart", `cancel ${end}`]);
          }
        }),
    },
    {
      id: "createLongPress.events.touch-only",
      says: "hears a finger and no mouse when events is touch alone",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { events: ["touch"] }, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(400);
          mouse(element, "mouseup");
          expect(calls).toEqual([]);
          touch(element, "touchstart");
          passes(400);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
        }),
    },
    {
      id: "createLongPress.events.mouse-only",
      says: "hears a mouse and no finger when events is mouse alone",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { events: ["mouse"] }, ({ element, calls, passes }) => {
          touch(element, "touchstart");
          passes(400);
          touch(element, "touchend", [], [[0, 0]]);
          expect(calls).toEqual([]);
          mouse(element, "mousedown");
          passes(400);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
        }),
    },
    {
      id: "createLongPress.events.mouse-after-a-tap",
      says: "hears the mouse events a browser sends after a tap as a press of their own",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls }) => {
          touch(element, "touchstart");
          touch(element, "touchend", [], [[0, 0]]);
          mouse(element, "mousedown");
          mouse(element, "mouseup");
          expect(calls).toEqual([
            "start touchstart",
            "cancel touchend",
            "start mousedown",
            "cancel mouseup",
          ]);
        }),
    },
    {
      id: "createLongPress.move.beyond",
      says: "cancels when the finger or the mouse moves more than 10 pixels, with cancelOnMove",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: true }, ({ element, calls, passes }) => {
          touch(element, "touchstart", [[5, 5]]);
          touch(element, "touchmove", [[13, 13]]);
          passes(1000);
          expect(calls).toEqual(["start touchstart", "cancel touchmove"]);
          calls.length = 0;
          mouse(element, "mousedown", [5, 5]);
          mouse(element, "mousemove", [5, 16]);
          passes(1000);
          expect(calls).toEqual(["start mousedown", "cancel mousemove"]);
        }),
    },
    {
      id: "createLongPress.move.within",
      says: "keeps the press for a move of 10 pixels or less, with cancelOnMove",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: true }, ({ element, calls, passes }) => {
          touch(element, "touchstart", [[5, 5]]);
          touch(element, "touchmove", [[11, 13]]);
          passes(400);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
        }),
    },
    {
      id: "createLongPress.move.custom",
      says: "takes a number of cancelOnMove as the pixels it may move",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: 30 }, ({ element, calls, passes }) => {
          touch(element, "touchstart");
          touch(element, "touchmove", [[30, 0]]);
          expect(calls).toEqual(["start touchstart"]);
          touch(element, "touchmove", [[31, 0]]);
          passes(1000);
          expect(calls).toEqual(["start touchstart", "cancel touchmove"]);
        }),
    },
    {
      id: "createLongPress.move.zero",
      says: "cancels on any movement when cancelOnMove is 0, and not on a move that goes nowhere",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: 0 }, ({ element, calls, passes }) => {
          touch(element, "touchstart", [[5, 5]]);
          touch(element, "touchmove", [[5, 5]]);
          passes(400);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
          touch(element, "touchend", [], [[5, 5]]);
          calls.length = 0;
          touch(element, "touchstart", [[5, 5]]);
          touch(element, "touchmove", [[6, 5]]);
          passes(1000);
          expect(calls).toEqual(["start touchstart", "cancel touchmove"]);
        }),
    },
    {
      id: "createLongPress.move.off",
      says: "keeps the press for any movement without cancelOnMove",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          touch(element, "touchstart");
          touch(element, "touchmove", [[300, 300]]);
          passes(400);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
        }),
    },
    {
      id: "createLongPress.move.after-the-long-press",
      says: "calls nothing for a move after the long press, and onFinish at its end",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: true }, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          passes(400);
          mouse(element, "mousemove", [50, 0]);
          expect(calls).toEqual(["start mousedown", "press mousedown"]);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown", "press mousedown", "finish mouseup"]);
        }),
    },
    {
      id: "createLongPress.move.no-touch",
      says: "keeps the press for a touch event that names no finger",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, { cancelOnMove: 0 }, ({ element, calls, passes }) => {
          touch(element, "touchstart");
          touch(element, "touchmove", []);
          expect(calls).toEqual(["start touchstart"]);
          touch(element, "touchmove", [], [[9, 0]]);
          passes(1000);
          expect(calls).toEqual(["start touchstart", "cancel touchmove"]);
          calls.length = 0;
          touch(element, "touchend", []);
          touch(element, "touchstart", []);
          touch(element, "touchmove", [[9, 0]]);
          passes(400);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
        }),
    },
    {
      id: "createLongPress.options.live",
      says: "reads its options when an event needs them, and a press outlives a change of them",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [events, setEvents] = env.createSignal<readonly ("mouse" | "touch")[]>(["mouse"]);
        const [threshold, setThreshold] = env.createSignal(400);
        const options: LongPressOptions = { events, threshold };
        pressable(env, options, ({ element, calls, passes }) => {
          mouse(element, "mousedown");
          setEvents(["touch"]);
          setThreshold(100);
          env.flush();
          passes(399);
          expect(calls).toEqual(["start mousedown"]);
          passes(1);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown", "press mousedown", "finish mouseup"]);
          calls.length = 0;
          mouse(element, "mousedown");
          touch(element, "touchstart");
          passes(100);
          expect(calls).toEqual(["start touchstart", "press touchstart"]);
        });
      },
    },
    {
      id: "createLongPress.options.loading",
      says: "presses by the defaults while its options load, and takes them once loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placed({}, "button");
        const calls: string[] = [];
        const ref = env.mount(() =>
          env.library.createLongPress(() => calls.push("press"), {
            threshold: later(50),
            events: later(["touch"] as const),
            cancelOnMove: later(1),
            onStart: () => calls.push("start"),
            onFinish: () => calls.push("finish"),
            onCancel: () => calls.push("cancel"),
          }),
        );
        ref(element);
        env.flush();
        withHeldTimers(env.replaced, (passes) => {
          mouse(element, "mousedown");
          mouse(element, "mousemove", [30, 0]);
          passes(399);
          expect(calls).toEqual(["start"]);
          passes(1);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start", "press", "finish"]);
        });
        calls.length = 0;
        await load();
        withHeldTimers(env.replaced, (passes) => {
          mouse(element, "mousedown");
          expect(calls).toEqual([]);
          touch(element, "touchstart");
          passes(50);
          touch(element, "touchend");
          touch(element, "touchstart");
          touch(element, "touchmove", [[5, 0]]);
          expect(calls).toEqual(["start", "press", "finish", "start", "cancel"]);
        });
      },
    },
    {
      id: "createLongPress.options.failing",
      says: "drops the press when events throws during it, and starts anew once it does not",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const broken = new Error("events did not load");
        const [failing, setFailing] = env.createSignal(false);
        const events = () => {
          if (failing()) throw broken;
          return ["mouse"] as const;
        };
        const reported = nextReportedError();
        pressable(env, { events }, ({ element, calls, waiting }) => {
          mouse(element, "mousedown");
          setFailing(true);
          env.flush();
          mouse(element, "mouseup");
          expect(waiting()).toBe(0);
          setFailing(false);
          env.flush();
          mouse(element, "mousedown");
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown", "start mousedown", "cancel mouseup"]);
        });
        expect(await reported).toBe(broken);
      },
    },
    {
      id: "createLongPress.options.callbacks-untracked",
      says: "lets a callback read signals when an effect sends the event",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [step] = env.createSignal(8);
        const read: number[] = [];
        const tell = () => read.push(step());
        const options = { onStart: tell, onCancel: tell };
        pressable(env, options, ({ element }) => {
          env.mount(() =>
            createEffect(
              () => undefined,
              () => {
                mouse(element, "mousedown");
                mouse(element, "mouseup");
              },
            ),
          );
          env.flush();
          expect(read).toEqual([8, 8]);
        });
      },
    },
    {
      id: "createLongPress.options.callbacks-left-out",
      says: "needs no callback but the handler",
      status: "holds",
      env: "browser",
      check: (env) =>
        withHeldTimers(env.replaced, (passes) => {
          const element = placed();
          const calls: string[] = [];
          const ref = env.mount(() =>
            env.library.createLongPress((event) => calls.push(event.type)),
          );
          ref(element);
          env.flush();
          mouse(element, "mousedown");
          mouse(element, "mouseup");
          mouse(element, "mousedown");
          passes(400);
          mouse(element, "mouseup");
          expect(calls).toEqual(["mousedown"]);
        }),
    },
    {
      id: "createLongPress.ref.stopped",
      says: "hears a press on a widget inside that stops its events",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes }) => {
          const widget = childOf(element, "span");
          for (const type of ["mousedown", "mouseup"]) {
            widget.addEventListener(type, (event) => event.stopPropagation());
          }
          mouse(widget, "mousedown");
          passes(400);
          mouse(widget, "mouseup");
          expect(calls).toEqual(["start mousedown", "press mousedown", "finish mouseup"]);
        }),
    },
    {
      id: "createLongPress.ref.element-removed",
      says: "drops a press when the branch that rendered its element is gone, and starts anew after",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes, waiting, leave }) => {
          mouse(element, "mousedown");
          leave();
          env.flush();
          expect(waiting()).toBe(0);
          passes(1000);
          mouse(element, "mouseup");
          expect(calls).toEqual(["start mousedown"]);
        }),
    },
    {
      id: "createLongPress.lifecycle.dispose",
      says: "calls nothing after its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        pressable(env, {}, ({ element, calls, passes, waiting }) => {
          mouse(element, "mousedown");
          passes(200);
          env.unmount();
          expect(waiting()).toBe(0);
          passes(1000);
          mouse(element, "mouseup");
          mouse(element, "mousedown");
          expect(calls).toEqual(["start mousedown"]);
        }),
    },
    {
      id: "createLongPress.lifecycle.disposing",
      says: "reads no option and calls nothing for a press while its owner is being disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placed({}, "button");
        const heard: string[] = [];
        const ref = env.mount(() => {
          const press = env.library.createLongPress(() => heard.push("press"), {
            get threshold() {
              heard.push("threshold");
              return 0;
            },
            onStart: () => heard.push("start"),
          });
          onCleanup(() => mouse(element, "mousedown"));
          return press;
        });
        ref(element);
        env.flush();
        env.unmount();
        expect(heard).toEqual([]);
      },
    },
    {
      id: "createLongPress.server.no-browser-read",
      says: "gives a ref on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const given: string[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            given.push(typeof library.createLongPress(() => undefined));
            return "";
          });
        });
        expect([touched, given]).toEqual([[], ["function"]]);
      },
    },
  ],
};

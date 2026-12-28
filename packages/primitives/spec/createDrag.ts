import { createEffect, createRoot, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  childOf,
  editedTextIn,
  nextReportedError,
  inShadowOf,
  nativeDragStarts,
  optionsThatLoad,
  placed,
  pointerAt,
  selectionStarts,
  waitsForAnswerOf,
} from "#/spec/gestures.ts";
import type { DragOptions, DragState } from "#/src/index.ts";

function draggable(
  { library, mount, flush }: PrimitiveBrowserEnv,
  options?: DragOptions | (() => DragOptions),
  handler?: (state: DragState) => void,
  element = placed(),
) {
  const states: DragState[] = [];
  const { ref, active } = mount(() =>
    library.createDrag(
      (state) => {
        states.push(state);
        handler?.(state);
      },
      typeof options === "function" ? options() : options,
    ),
  );
  const leave = branch(() => ref(element));
  flush();
  const send = (
    type: "down" | "move" | "up" | "cancel",
    at: readonly [number, number] = [0, 0],
    init: Parameters<typeof pointerAt>[3] = {},
  ) => {
    const event = pointerAt(type === "down" ? element : document, `pointer${type}`, at, init);
    flush();
    return event;
  };
  const movements = () => states.map(({ movement }) => movement);
  return { element, states, active, leave, send, movements };
}

export const createDragSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDrag.start.at-once",
      says: "calls the handler at the press, with first, when there is no threshold",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env);
        const event = send("down", [10, 20], { time: 100 });
        const [{ cancel, ...state }] = states;
        expect(state).toEqual({
          xy: [10, 20],
          initial: [10, 20],
          movement: [0, 0],
          delta: [0, 0],
          distance: [0, 0],
          direction: [0, 0],
          velocity: [0, 0],
          elapsedTime: 0,
          first: true,
          last: false,
          active: true,
          tap: false,
          canceled: false,
          event,
        });
        expect(typeof cancel).toBe("function");
      },
    },
    {
      id: "createDrag.move.reports",
      says: "reports each move from the press and from the move before",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env);
        send("down", [10, 20], { time: 100 });
        send("move", [30, 15], { time: 110 });
        send("move", [25, 25], { time: 120 });
        expect(states.slice(1)).toMatchObject([
          {
            xy: [30, 15],
            initial: [10, 20],
            movement: [20, -5],
            delta: [20, -5],
            distance: [20, 5],
            direction: [1, -1],
            elapsedTime: 10,
            first: false,
            last: false,
            active: true,
          },
          {
            xy: [25, 25],
            movement: [15, 5],
            delta: [-5, 10],
            distance: [15, 5],
            direction: [-1, 1],
            elapsedTime: 20,
          },
        ]);
      },
    },
    {
      id: "createDrag.end.reports-last",
      says: "calls the handler with last when the pointer goes up",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env);
        send("down", [0, 0], { time: 0 });
        send("move", [10, 0], { time: 10 });
        send("up", [12, 0], { time: 20 });
        expect(states.at(-1)).toMatchObject({
          movement: [12, 0],
          delta: [2, 0],
          direction: [1, 0],
          velocity: [1, 0],
          elapsedTime: 20,
          first: false,
          last: true,
          active: false,
          tap: false,
          canceled: false,
        });
        send("move", [40, 0]);
        send("up", [40, 0]);
        expect(states.length).toBe(3);
      },
    },
    {
      id: "createDrag.active.follows",
      says: "is active from the start of a drag to its end",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { active, send } = draggable(env);
        const seen = [active()];
        for (const type of ["down", "move", "up"] as const) {
          send(type, [5, 0]);
          seen.push(active());
        }
        expect(seen).toEqual([false, true, true, false]);
      },
    },
    {
      id: "createDrag.selection.held",
      says: "stops text from being selected while the pointer is down, but in a field, and lets it after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, send } = draggable(env, { threshold: 5 });
        const field = childOf(element, "input");
        const note = childOf(element, "textarea");
        const edited = editedTextIn(element);
        const starts = () => [element, field, note, edited].map(selectionStarts);
        const before = starts();
        send("down");
        const during = starts();
        send("up");
        expect([before, during, starts()]).toEqual([
          [true, true, true, true],
          [false, true, true, true],
          [true, true, true, true],
        ]);
        expect(document.body.getAttribute("style")).toBe(null);
      },
    },
    {
      id: "createDrag.selection.shadow-root",
      says: "stops text from being selected in the shadow root around the element and in one inside it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = inShadowOf(placed());
        const inner = inShadowOf(childOf(element, "div"));
        const { send } = draggable(env, {}, undefined, element);
        const starts = () => [element, inner].map(selectionStarts);
        pointerAt(inner, "pointerdown");
        const during = starts();
        send("up");
        expect([during, starts()]).toEqual([
          [false, false],
          [true, true],
        ]);
      },
    },
    {
      id: "createDrag.options.loading",
      says: "drags by the defaults while its options load, holds nothing once the pointer is up, and takes them once loaded",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const { element, states, movements, send } = draggable(env, () => ({
          axis: later("x" as const),
          axisThreshold: later(5),
          enabled: later(true),
          filterTaps: later(true),
          tapThreshold: later(20),
          threshold: later(10),
        }));
        send("down");
        send("move", [4, 4]);
        send("up", [4, 4]);
        expect(movements()).toEqual([
          [0, 0],
          [4, 4],
          [4, 4],
        ]);
        expect([states.at(-1)?.tap, selectionStarts(element)]).toEqual([false, true]);
        states.length = 0;
        await load();
        send("down");
        expect(states).toEqual([]);
        send("up", [4, 4]);
        expect(states).toMatchObject([{ movement: [4, 0], tap: true }]);
      },
    },
    {
      id: "createDrag.options.failing",
      says: "ends the drag and lets text be selected when an option throws during it, and starts anew once it does not",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const broken = new Error("the threshold did not load");
        const [failing, setFailing] = env.createSignal(false);
        const threshold = () => {
          if (failing()) throw broken;
          return 0;
        };
        const { element, states, active, send } = draggable(env, { threshold });
        send("down");
        setFailing(true);
        env.flush();
        const reported = nextReportedError();
        send("move", [5, 0]);
        expect(await reported).toBe(broken);
        send("up", [5, 0]);
        expect([states.length, active(), selectionStarts(element)]).toEqual([1, false, true]);
        setFailing(false);
        env.flush();
        send("move", [9, 0]);
        expect(states.length).toBe(1);
        send("down");
        expect([states.length, active()]).toEqual([2, true]);
      },
    },
    {
      id: "createDrag.active.async-work",
      says: "is active and at rest at once when the handler starts async work, which it does not wait for",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [left, setLeft] = env.createSignal(0);
        const { active, send } = draggable(env, {}, ({ xy }) => setLeft(xy[0]));
        env.mount(() => waitsForAnswerOf(left));
        env.flush();
        send("down", [1, 0]);
        send("move", [2, 0]);
        const during = active();
        send("up", [3, 0]);
        expect([during, active()]).toEqual([true, false]);
      },
    },
    {
      id: "createDrag.selection.native-drag",
      says: "stops the browser's own drag of selected text, an image or a link while the pointer is down, and lets it after",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, send } = draggable(env, { threshold: 5 });
        const image = childOf(element, "img");
        const during: boolean[] = [];
        send("down");
        during.push(nativeDragStarts(image));
        send("move", [20, 0]);
        during.push(nativeDragStarts(image));
        send("up");
        expect([during, nativeDragStarts(image)]).toEqual([[false, false], true]);
      },
    },
    {
      id: "createDrag.start.again",
      says: "starts each drag anew after the one before",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env, { axis: "lock" });
        send("down", [0, 0]);
        send("move", [10, 0]);
        send("up", [10, 0]);
        states.length = 0;
        send("down", [50, 50]);
        send("move", [50, 60]);
        expect(states).toMatchObject([
          { first: true, initial: [50, 50], movement: [0, 0] },
          { first: false, initial: [50, 50], movement: [0, 10], delta: [0, 10] },
        ]);
      },
    },
    {
      id: "createDrag.threshold.waits",
      says: "calls nothing and is not active until the pointer has moved the threshold along an axis",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env, { threshold: 10 });
        send("down");
        send("move", [9, 9]);
        expect([states.length, active()]).toEqual([0, false]);
        send("move", [10, 9]);
        expect(active()).toBe(true);
        expect(states).toMatchObject([{ first: true, movement: [10, 9], delta: [1, 0] }]);
        send("move", [2, 2]);
        expect(states.at(-1)).toMatchObject({ first: false, movement: [2, 2] });
      },
    },
    {
      id: "createDrag.threshold.each-axis",
      says: "takes a threshold for each axis",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { movements, send } = draggable(env, { threshold: [20, 5] });
        send("down");
        send("move", [19, 4]);
        expect(movements()).toEqual([]);
        send("move", [0, 5]);
        expect(movements()).toEqual([[0, 5]]);
      },
    },
    {
      id: "createDrag.threshold.released-before",
      says: "calls nothing for a press that ends before the threshold without filterTaps",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env, { threshold: 10 });
        send("down");
        send("move", [3, 0]);
        send("up", [3, 0]);
        send("move", [30, 0]);
        expect([states.length, active()]).toEqual([0, false]);
      },
    },
    {
      id: "createDrag.tap.before-the-threshold",
      says: "tells a press before the threshold as a tap, with first and last, with filterTaps",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env, { threshold: 10, filterTaps: true });
        send("down", [0, 0], { time: 0 });
        send("up", [2, -1], { time: 40 });
        expect(states).toMatchObject([
          {
            tap: true,
            first: true,
            last: true,
            active: false,
            movement: [2, -1],
            delta: [2, -1],
            distance: [2, 1],
            direction: [1, -1],
            velocity: [0, 0],
            elapsedTime: 40,
          },
        ]);
      },
    },
    {
      id: "createDrag.tap.after-the-start",
      says: "tells a drag that ends near its start as a tap, with filterTaps alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const filterTaps of [true, false]) {
          const { states, send } = draggable(env, { filterTaps });
          send("down");
          send("up", [2, 0]);
          expect(states.map(({ tap }) => tap)).toEqual([false, filterTaps]);
        }
      },
    },
    {
      id: "createDrag.tap.too-far",
      says: "is no tap from tapThreshold on, 3 pixels when it is left out",
      status: "holds",
      env: "browser",
      check: (env) => {
        for (const { tapThreshold, at, tap } of [
          { tapThreshold: undefined, at: 2, tap: true },
          { tapThreshold: undefined, at: 3, tap: false },
          { tapThreshold: 6, at: 5, tap: true },
          { tapThreshold: 6, at: 6, tap: false },
        ]) {
          const { states, send } = draggable(env, {
            threshold: 10,
            filterTaps: true,
            tapThreshold,
          });
          send("down");
          send("up", [at, 0]);
          expect(states.map((state) => state.tap)).toEqual([tap]);
        }
      },
    },
    {
      id: "createDrag.axis.fixed",
      says: "reports movement along the axis it is given alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const along = (axis: "x" | "y") => {
          const { states, send } = draggable(env, { axis });
          send("down");
          send("move", [20, 15]);
          return states.at(-1);
        };
        expect(along("x")).toMatchObject({
          xy: [20, 15],
          movement: [20, 0],
          delta: [20, 0],
          distance: [20, 0],
        });
        expect(along("y")).toMatchObject({ movement: [0, 15], delta: [0, 15], direction: [0, 1] });
      },
    },
    {
      id: "createDrag.axis.lock",
      says: "locks to the axis with more movement once past axisThreshold, and keeps it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const across = draggable(env, { axis: "lock" });
        across.send("down");
        across.send("move", [1, 1]);
        across.send("move", [10, 3]);
        across.send("move", [10, 40]);
        expect(across.movements()).toEqual([
          [0, 0],
          [1, 1],
          [10, 0],
          [10, 0],
        ]);
        const down = draggable(env, { axis: "lock" });
        down.send("down");
        down.send("move", [3, 10]);
        down.send("up", [30, 10]);
        expect(down.movements()).toEqual([
          [0, 0],
          [0, 10],
          [0, 10],
        ]);
      },
    },
    {
      id: "createDrag.axis.lock-threshold",
      says: "waits for the axisThreshold it is given before it locks",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { movements, send } = draggable(env, { axis: "lock", axisThreshold: 10 });
        send("down");
        send("move", [10, 2]);
        send("move", [11, 2]);
        expect(movements()).toEqual([
          [0, 0],
          [10, 2],
          [11, 0],
        ]);
      },
    },
    {
      id: "createDrag.pointer.other-button",
      says: "starts for the primary button alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env);
        send("down", [0, 0], { button: 2 });
        send("move", [10, 0]);
        expect([states.length, active()]).toEqual([0, false]);
      },
    },
    {
      id: "createDrag.pointer.other-pointer",
      says: "follows the pointer that started it and no other",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env);
        send("down");
        for (const type of ["down", "move", "up", "cancel"] as const) {
          send(type, [50, 50], { pointerId: 2 });
        }
        expect([states.length, active()]).toEqual([1, true]);
        send("move", [5, 0]);
        expect(states.at(-1)).toMatchObject({ initial: [0, 0], movement: [5, 0] });
      },
    },
    {
      id: "createDrag.cancel.by-the-browser",
      says: "calls the handler with canceled and last when the browser cancels the pointer",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env);
        send("down", [10, 10], { time: 0 });
        send("move", [30, 10], { time: 10 });
        send("cancel", [0, 0], { time: 20 });
        expect(states.at(-1)).toMatchObject({
          delta: [0, 0],
          direction: [0, 0],
          velocity: [0, 0],
          elapsedTime: 20,
          first: false,
          last: true,
          active: false,
          tap: false,
          canceled: true,
        });
        expect(active()).toBe(false);
      },
    },
    {
      id: "createDrag.cancel.last-position",
      says: "reports a cancel at the last position of the pointer, whatever the event says",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env);
        send("down", [10, 10]);
        send("move", [30, 15]);
        send("cancel", [0, 0]);
        expect(states.at(-1)).toMatchObject({
          xy: [30, 15],
          movement: [20, 5],
          distance: [20, 5],
        });
      },
    },
    {
      id: "createDrag.cancel.before-the-threshold",
      says: "tells a cancel before the threshold too, as first and last",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env, { threshold: 10 });
        send("down");
        send("cancel");
        expect(states).toMatchObject([{ first: true, last: true, canceled: true, active: false }]);
      },
    },
    {
      id: "createDrag.cancel.by-the-handler",
      says: "ends the gesture with no other call when the handler calls cancel",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, active, send } = draggable(env, undefined, ({ movement, cancel }) => {
          if (movement[0] >= 10) cancel();
        });
        send("down");
        send("move", [10, 0]);
        expect(active()).toBe(false);
        send("move", [20, 0]);
        send("up", [20, 0]);
        expect(states.length).toBe(2);
        states[0].cancel();
        send("down");
        send("move", [5, 0]);
        expect([states.length, active()]).toEqual([4, true]);
      },
    },
    {
      id: "createDrag.cancel.of-the-element-before",
      says: "ends nothing when code calls a cancel it kept from the element its ref was on before",
      status: "holds",
      env: "browser",
      check: (env) => {
        const states: DragState[] = [];
        const { ref, active } = env.mount(() =>
          env.library.createDrag((state) => states.push(state)),
        );
        for (const element of [placed(), placed()]) {
          ref(element);
          env.flush();
          pointerAt(element, "pointerdown");
        }
        states[0].cancel();
        env.flush();
        expect(active()).toBe(true);
      },
    },
    {
      id: "createDrag.cancel.at-the-start",
      says: "follows nothing after the handler cancels its first call",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, states, active, send } = draggable(env, undefined, ({ cancel }) =>
          cancel(),
        );
        send("down");
        send("move", [10, 0]);
        expect([states.length, active(), selectionStarts(element)]).toEqual([1, false, true]);
      },
    },
    {
      id: "createDrag.enabled.off",
      says: "starts nothing while enabled is false, and lets a drag that is going on go on",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [enabled, setEnabled] = env.createSignal(false);
        const { states, active, send } = draggable(env, { enabled });
        send("down");
        send("move", [10, 0]);
        expect([states.length, active()]).toEqual([0, false]);
        setEnabled(true);
        env.flush();
        send("down");
        setEnabled(false);
        env.flush();
        send("move", [10, 0]);
        send("up", [10, 0]);
        expect(states.map(({ last }) => last)).toEqual([false, false, true]);
        send("down");
        expect(states.length).toBe(3);
      },
    },
    {
      id: "createDrag.options.live",
      says: "reads each option when a pointer event needs it",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [axis, setAxis] = env.createSignal<"x" | "y">("x");
        const { movements, send } = draggable(env, { axis });
        send("down");
        send("move", [5, 5]);
        setAxis("y");
        env.flush();
        send("move", [6, 6]);
        expect(movements()).toEqual([
          [0, 0],
          [5, 0],
          [0, 6],
        ]);
      },
    },
    {
      id: "createDrag.velocity.of-a-move",
      says: "gives the speed of each move in pixels per millisecond, and the last one when no time passed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { states, send } = draggable(env);
        send("down", [0, 0], { time: 100 });
        send("move", [-20, 10], { time: 110 });
        send("move", [-25, 10], { time: 110 });
        expect(states.map(({ velocity }) => velocity)).toEqual([
          [0, 0],
          [2, 1],
          [2, 1],
        ]);
      },
    },
    {
      id: "createDrag.velocity.after-a-rest",
      says: "gives no speed at the end when the pointer rested for more than 100 milliseconds",
      status: "holds",
      env: "browser",
      check: (env) => {
        const speedAfter = (rest: number) => {
          const { states, send } = draggable(env);
          send("down", [0, 0], { time: 0 });
          send("move", [20, 0], { time: 10 });
          send("up", [20, 0], { time: 10 + rest });
          return states.at(-1)?.velocity;
        };
        expect([speedAfter(100), speedAfter(101)]).toEqual([
          [2, 0],
          [0, 0],
        ]);
      },
    },
    {
      id: "createDrag.ref.stopped",
      says: "hears a pointer whose events a widget stops",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, states } = draggable(env);
        const widget = childOf(element, "span");
        for (const type of ["pointerdown", "pointermove", "pointerup"]) {
          widget.addEventListener(type, (event) => event.stopPropagation());
          pointerAt(widget, type);
        }
        expect(states.map(({ last }) => last)).toEqual([false, false, true]);
      },
    },
    {
      id: "createDrag.ref.element-removed",
      says: "drops the drag when the branch that rendered its element is gone, and calls nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, states, active, send, leave } = draggable(env);
        send("down");
        expect(active()).toBe(true);
        leave();
        env.flush();
        send("move", [10, 0]);
        send("up", [10, 0]);
        expect([states.length, active(), selectionStarts(element)]).toEqual([1, false, true]);
      },
    },
    {
      id: "createDrag.lifecycle.dispose",
      says: "calls nothing after its owner is disposed, and lets text be selected again",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, states, active, send } = draggable(env);
        send("down");
        env.unmount();
        env.flush();
        send("move", [10, 0]);
        send("down");
        states[0].cancel();
        env.flush();
        expect([states.length, active(), selectionStarts(element)]).toEqual([1, false, true]);
      },
    },
    {
      id: "createDrag.lifecycle.disposing",
      says: "reads no option and calls nothing for a press while its owner is being disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placed();
        const heard: string[] = [];
        const ref = env.mount(() => {
          const drag = env.library.createDrag(() => heard.push("handler"), {
            get threshold() {
              heard.push("threshold");
              return 0;
            },
          });
          onCleanup(() => pointerAt(element, "pointerdown"));
          return drag.ref;
        });
        ref(element);
        env.flush();
        env.unmount();
        expect(heard).toEqual([]);
      },
    },
    {
      id: "createDrag.lifecycle.stopped-by-active",
      says: "calls nothing more when an effect on active disposes its owner",
      status: "holds",
      env: "browser",
      check: (env) => {
        const element = placed();
        const heard: boolean[] = [];
        const { ref, active, dispose } = createRoot((dispose) => ({
          ...env.library.createDrag((state) => heard.push(state.active)),
          dispose,
        }));
        ref(element);
        env.flush();
        env.mount(() =>
          createEffect(active, (dragging) => {
            if (dragging) dispose();
          }),
        );
        env.flush();
        pointerAt(element, "pointerdown");
        expect(heard).toEqual([]);
      },
    },
    {
      id: "createDrag.server.initial-value",
      says: "is not active on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createDrag(() => undefined).active());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [false]]);
      },
    },
  ],
};

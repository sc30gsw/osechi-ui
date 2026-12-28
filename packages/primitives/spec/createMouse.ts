import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import {
  area,
  errorsOnTheWindow,
  mouse,
  optionsThatLoad,
  placedArea,
  stopsPropagation,
} from "#/spec/pointer.ts";
import { readOnTheServer } from "#/spec/server.ts";
import type { MouseOptions } from "#/src/index.ts";

function over(
  { library, mount, flush }: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  options?: MouseOptions,
) {
  const element = placedArea();
  const { ref, x, y } = mount(() => library.createMouse<HTMLElement>(options));
  const at = () => {
    flush();
    return [x(), y()];
  };
  return { element, ref, at };
}

export const createMouseSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMouse.position.follows",
      says: "is 0, 0 until the mouse moves over the element, and then its position from the element's left and top edges",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        ref(element);
        expect(at()).toEqual([0, 0]);
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        expect(at()).toEqual([30, 12]);
        mouse(document, "mousemove", [area.left + 90, area.top + 90]);
        expect(at()).toEqual([30, 12]);
      },
    },
    {
      id: "createMouse.position.whole-and-not-negative",
      says: "gives whole numbers, and 0 for a position above or left of the element",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        element.style.left = `${area.left + 0.4}px`;
        ref(element);
        env.flush();
        mouse(element, "mousemove", [area.left + 30, area.top - 5]);
        expect(at()).toEqual([30, 0]);
      },
    },
    {
      id: "createMouse.leave.keeps-the-position",
      says: "keeps the last position when the mouse leaves",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        ref(element);
        env.flush();
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        mouse(element, "mouseleave");
        expect(at()).toEqual([30, 12]);
      },
    },
    {
      id: "createMouse.leave.reset-on-exit",
      says: "goes back to 0, 0 when the mouse leaves with resetOnExit, which follows a change and keeps the position until then",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [resetOnExit, setResetOnExit] = env.createSignal(false);
        const { element, ref, at } = over(env, { resetOnExit });
        ref(element);
        env.flush();
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        setResetOnExit(true);
        expect(at()).toEqual([30, 12]);
        mouse(element, "mouseleave");
        expect(at()).toEqual([0, 0]);
      },
    },
    {
      id: "createMouse.leave.reset-loading",
      says: "keeps the last position while resetOnExit loads, with no error, and goes back to 0, 0 at the next leave once it is there",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { later, load } = optionsThatLoad(env.flush);
        const element = placedArea();
        const { ref, x, y } = env.mount(() =>
          env.library.createMouse<HTMLElement>({ resetOnExit: later(true) }),
        );
        ref(element);
        env.flush();
        const errors = await errorsOnTheWindow(() => {
          mouse(element, "mousemove", [area.left + 30, area.top + 12]);
          mouse(element, "mouseleave");
        });
        await load();
        expect({ errors, at: [x(), y()] }).toEqual({ errors: [], at: [30, 12] });
        mouse(element, "mouseleave");
        env.flush();
        expect([x(), y()]).toEqual([0, 0]);
      },
    },
    {
      id: "createMouse.events.stopped",
      says: "hears a move that a widget inside stopped",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        const inner = document.createElement("span");
        element.append(inner);
        stopsPropagation(inner, ["mousemove"]);
        ref(element);
        env.flush();
        mouse(inner, "mousemove", [area.left + 30, area.top + 12]);
        expect(at()).toEqual([30, 12]);
      },
    },
    {
      id: "createMouse.ref.moves",
      says: "is 0, 0 once its ref moves to another element, and follows that element alone",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        const second = placedArea();
        ref(element);
        env.flush();
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        ref(second);
        expect(at()).toEqual([0, 0]);
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        expect(at()).toEqual([0, 0]);
        mouse(second, "mousemove", [area.left + 5, area.top + 6]);
        expect(at()).toEqual([5, 6]);
      },
    },
    {
      id: "createMouse.ref.element-removed",
      says: "is 0, 0 once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        const leave = branch(() => ref(element));
        env.flush();
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        expect(at()).toEqual([30, 12]);
        leave();
        element.remove();
        env.flush();
        expect(at()).toEqual([0, 0]);
      },
    },
    {
      id: "createMouse.lifecycle.dispose",
      says: "hears the element no more once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { element, ref, at } = over(env);
        ref(element);
        env.flush();
        env.unmount();
        mouse(element, "mousemove", [area.left + 30, area.top + 12]);
        expect(at()).toEqual([0, 0]);
      },
    },
    {
      id: "createMouse.server.initial-value",
      says: "is 0, 0 on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { x, y } = env.library.createMouse({ resetOnExit: true });
          see(x(), y());
        });
        expect(read).toEqual({ touched: [], seen: [0, 0] });
      },
    },
  ],
};

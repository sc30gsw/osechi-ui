import { createEffect, createMemo } from "solid-js";
import { branch } from "#/spec/branch.ts";
import { expect } from "vite-plus/test";
import {
  framePage,
  placed,
  shadowIn,
  stopsFocusEvents,
  withNoFocusout,
} from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";
import type { FocusWithinOptions } from "#/src/index.ts";

function region(parent?: ParentNode) {
  const element = placed("div", parent);
  return { element, first: placed("button", element), second: placed("button", element) };
}

function within(
  { library, mount, flush }: Pick<PrimitiveBrowserEnv, "library" | "mount" | "flush">,
  element: HTMLElement,
  options?: FocusWithinOptions,
) {
  const calls: string[] = [];
  const { ref, focused } = mount(() =>
    library.createFocusWithin<HTMLElement>({
      onFocus: (event) => calls.push(event.type),
      onBlur: (event) => calls.push(event?.type ?? "no event"),
      ...options,
    }),
  );
  ref(element);
  flush();
  const settled = async () => {
    await nextTask();
    flush();
    return { calls: [...calls], focused: focused() };
  };
  return { ref, focused, calls, settled };
}

export const createFocusWithinSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFocusWithin.focus.enter-and-leave",
      says: "turns true and calls onFocus when focus enters the element, and turns false and calls onBlur before the code that moves focus outside returns, each time",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const outside = placed("button");
        const { calls, focused, settled } = within(env, element);
        expect(focused()).toBe(false);
        first.focus();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
        outside.focus();
        expect(calls).toEqual(["focusin", "focusout"]);
        first.focus();
        outside.focus();
        expect(await settled()).toEqual({
          calls: ["focusin", "focusout", "focusin", "focusout"],
          focused: false,
        });
      },
    },
    {
      id: "createFocusWithin.focus.move-inside",
      says: "calls nothing while focus moves between elements inside, an SVG element among them",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first, second } = region();
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.setAttribute("tabindex", "0");
        element.append(icon);
        const { settled } = within(env, element);
        for (const inside of [first, icon, second, icon]) {
          inside.focus();
          expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
        }
      },
    },
    {
      id: "createFocusWithin.focus.in-a-frame",
      says: "calls nothing while focus moves between elements inside, in a frame's page",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first, second } = region(framePage().body);
        const { settled } = within(env, element);
        first.focus();
        second.focus();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
      },
    },
    {
      id: "createFocusWithin.focus.stopped",
      says: "hears a move whose focus events a widget inside stopped",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        stopsFocusEvents(first);
        const { settled } = within(env, element);
        first.focus();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
      },
    },
    {
      id: "createFocusWithin.blur.to-nothing",
      says: "turns false and calls onBlur once, a microtask after focus leaves for nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const { calls, settled } = within(env, element);
        first.focus();
        first.blur();
        expect(calls).toEqual(["focusin"]);
        await Promise.resolve();
        expect(calls).toEqual(["focusin", "focusout"]);
        expect(await settled()).toEqual({ calls: ["focusin", "focusout"], focused: false });
      },
    },
    {
      id: "createFocusWithin.blur.back-in-the-same-task",
      says: "calls nothing when the focused element is blurred or removed and another inside takes focus in the same task",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first, second } = region();
        const { settled } = within(env, element);
        first.focus();
        first.blur();
        second.focus();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
        second.remove();
        first.focus();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
      },
    },
    {
      id: "createFocusWithin.removal.no-focusout",
      says: "turns false and calls onBlur once, with no event, when the focused element is removed in an engine that sends no focusout for it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const { settled } = within(env, element);
        first.focus();
        await nextTask();
        withNoFocusout(() => first.remove());
        expect(await settled()).toEqual({ calls: ["focusin", "no event"], focused: false });
      },
    },
    {
      id: "createFocusWithin.removal.outer-shadow-host",
      says: "turns false and calls onBlur once when the outer of two shadow hosts around its focused element is removed with no focusout",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const outer = shadowIn(shadowIn().root);
        const { element, first } = region(outer.root);
        const { settled } = within(env, element);
        first.focus();
        await nextTask();
        withNoFocusout(() => outer.host.remove());
        expect(await settled()).toEqual({ calls: ["focusin", "no event"], focused: false });
      },
    },
    {
      id: "createFocusWithin.removal.as-focus-enters",
      says: "turns false and calls onBlur once when a listener takes the element out as focus enters it, with no focusout, and the page puts it back",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const { settled } = within(env, element);
        const { parentNode } = element;
        window.addEventListener("focusin", () => withNoFocusout(() => element.remove()), {
          capture: true,
          once: true,
        });
        first.focus();
        await nextTask();
        parentNode?.append(element);
        expect(await settled()).toEqual({ calls: ["focusin", "no event"], focused: false });
      },
    },
    {
      id: "createFocusWithin.removal.by-its-branch",
      says: "turns false and calls onBlur once when the branch that rendered its element goes with focus inside, while its own owner lives",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { ref, calls, settled } = within(env, placed("div"));
        for (const removing of [(remove: () => void) => remove(), withNoFocusout]) {
          const { element, first } = region();
          const leave = branch(() => ref(element));
          env.flush();
          first.focus();
          await nextTask();
          leave();
          removing(() => element.remove());
          env.flush();
          expect((await settled()).focused).toBe(false);
          expect(calls.splice(0)).toEqual([
            "focusin",
            expect.stringMatching(/^(focusout|no event)$/),
          ]);
        }
      },
    },
    {
      id: "createFocusWithin.removal.replacement",
      says: "turns false when its focused element leaves the page, and true again when focus enters the one that replaces it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const { ref, focused, settled } = within(env, element);
        first.focus();
        await nextTask();
        element.remove();
        expect((await settled()).focused).toBe(false);
        const next = region();
        ref(next.element);
        env.flush();
        expect(focused()).toBe(false);
        next.first.focus();
        expect((await settled()).focused).toBe(true);
      },
    },
    {
      id: "createFocusWithin.callbacks.latest-value",
      says: "runs callbacks that read a signal with the signal's current value",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const seen: string[] = [];
        const [round, setRound] = env.createSignal(1);
        const { settled } = within(env, element, {
          onFocus: () => seen.push(`focus ${round()}`),
          onBlur: () => seen.push(`blur ${round()}`),
        });
        for (const next of [2, 3]) {
          first.focus();
          first.blur();
          await settled();
          setRound(next);
          env.flush();
        }
        expect(seen).toEqual(["focus 1", "blur 1", "focus 2", "blur 2"]);
      },
    },
    {
      id: "createFocusWithin.ref.already-focused",
      says: "is true once its ref receives an element that holds focus already, and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        first.focus();
        const { settled } = within(env, element);
        expect(await settled()).toEqual({ calls: [], focused: true });
      },
    },
    {
      id: "createFocusWithin.ref.page-with-no-focus",
      says: "is false on the body or the root element of a page where nothing has focus, though the page names the body as its active element",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { body } = framePage();
        const field = placed("input", body);
        for (const element of [body, body.ownerDocument.documentElement]) {
          const { focused, settled } = within(env, element);
          expect(focused()).toBe(false);
          field.focus();
          expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
          field.blur();
          env.unmount();
        }
      },
    },
    {
      id: "createFocusWithin.ref.moves",
      says: "stays true and calls nothing when its ref receives the same element again, or an ancestor or a descendant that holds focus too, and follows the new one",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const outer = placed("div");
        const { element, first } = region(outer);
        const beside = placed("button", outer);
        const { ref, focused, settled } = within(env, element);
        first.focus();
        await nextTask();
        for (const next of [element, outer, element]) {
          ref(next);
          env.flush();
          expect(focused()).toBe(true);
        }
        expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
        beside.focus();
        expect(await settled()).toEqual({ calls: ["focusin", "focusout"], focused: false });
      },
    },
    {
      id: "createFocusWithin.ref.element-removed",
      says: "hears nothing from its element once the branch that rendered it is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const { ref, settled } = within(env, placed("div"));
        const leave = branch(() => ref(element));
        env.flush();
        leave();
        element.remove();
        env.flush();
        first.dispatchEvent(new FocusEvent("focusin", { bubbles: true, composed: true }));
        expect((await settled()).calls.length).toBe(0);
      },
    },
    {
      id: "createFocusWithin.tree.shadow-root",
      says: "follows focus inside an element of a shadow root, and inside one whose shadow root holds focus",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { host, root } = shadowIn();
        const { element, first, second } = region(root);
        const inner = within(env, element);
        const around = within(env, host);
        first.focus();
        second.focus();
        expect(await inner.settled()).toEqual({ calls: ["focusin"], focused: true });
        expect(await around.settled()).toEqual({ calls: ["focusin"], focused: true });
        second.blur();
        expect(await inner.settled()).toEqual({ calls: ["focusin", "focusout"], focused: false });
        expect(await around.settled()).toEqual({ calls: ["focusin", "focusout"], focused: false });
      },
    },
    {
      id: "createFocusWithin.tree.slotted",
      says: "counts focus on slotted content, alone or wrapped, in one shadow root or two, and keeps it when the ref moves to an ancestor of the slot",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const nested of [false, true]) {
          for (const wrapped of [false, true]) {
            const { host, root } = shadowIn(nested ? shadowIn().root : undefined);
            const outer = placed("div", root);
            const element = placed("div", outer);
            placed("slot", element);
            const field = placed("input", wrapped ? placed("div", host) : host);
            const { ref, focused, settled } = within(env, element);
            field.focus();
            expect(await settled()).toEqual({ calls: ["focusin"], focused: true });
            ref(outer);
            env.flush();
            expect(focused()).toBe(true);
            field.blur();
            expect(await settled()).toEqual({ calls: ["focusin", "focusout"], focused: false });
            env.unmount();
          }
        }
      },
    },
    {
      id: "createFocusWithin.lifecycle.dispose",
      says: "is false once its reactive owner is disposed, and calls nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first, second } = region();
        const { settled } = within(env, element);
        first.focus();
        await nextTask();
        env.unmount();
        second.focus();
        second.blur();
        expect(await settled()).toEqual({ calls: ["focusin"], focused: false });
      },
    },
    {
      id: "createFocusWithin.lifecycle.rerun",
      says: "calls nothing when the computation it was called in runs again, whether focus is inside, has just left for nothing, or was in an element just removed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const { element, first } = region();
        const leaving = {
          "focus inside": () => undefined,
          "focus just left": () => first.blur(),
          "element just removed": () => withNoFocusout(() => element.remove()),
        };
        for (const [name, leave] of Object.entries(leaving)) {
          document.body.append(element);
          const calls: string[] = [];
          const [shown, setShown] = env.createSignal(true);
          env.mount(() => {
            const component = createMemo(() => {
              if (!shown()) return;
              const { ref } = env.library.createFocusWithin<HTMLElement>({
                onFocus: () => calls.push("onFocus"),
                onBlur: () => calls.push("onBlur"),
              });
              ref(element);
            });
            createEffect(component, () => undefined);
          });
          first.focus();
          await nextTask();
          leave();
          setShown(false);
          env.flush();
          element.remove();
          await nextTask();
          expect([name, ...calls]).toEqual([name, "onFocus"]);
        }
      },
    },
    {
      id: "createFocusWithin.server.false",
      says: "is false on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createFocusWithin().focused());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [false]]);
      },
    },
  ],
};

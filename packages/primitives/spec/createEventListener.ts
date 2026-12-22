import { createEffect, createRoot } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { fire, listenerEntries, ping } from "#/spec/listener-checks.ts";

function box(): HTMLElement {
  const element = document.createElement("div");
  document.body.append(element);
  return element;
}

export const createEventListenerSpec: PrimitiveSpec = {
  entries: [
    ...listenerEntries({
      unit: "createEventListener",
      listen: (library, type, listener, options) =>
        library.createEventListener<string, HTMLElement>(type, listener, options),
      targetOf: (element) => element,
    }),
    {
      id: "createEventListener.listener.this",
      says: "calls the listener with its element as this",
      status: {
        until: "createEventListener 1",
        fails: "expected [ false ] to deeply equal [ true ]",
      },
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = box();
        const selves: unknown[] = [];
        const ref = mount(() =>
          library.createEventListener(ping, function (this: unknown) {
            selves.push(this);
          }),
        );
        ref(element);
        flush();
        fire(element);
        expect(selves.map((self) => self === element)).toEqual([true]);
      },
    },
    {
      id: "createEventListener.ref.moves",
      says: "moves the listener to the element its ref receives next",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second] = [box(), box()];
        const seen: unknown[] = [];
        const ref = mount(() =>
          library.createEventListener(ping, (event) => seen.push(event.target)),
        );
        ref(first);
        flush();
        fire(first);
        ref(second);
        flush();
        fire(first);
        fire(second);
        expect(seen.map((target) => (target === first ? "first" : "second"))).toEqual([
          "first",
          "second",
        ]);
      },
    },
    {
      id: "createEventListener.ref.two-elements",
      says: "listens on both elements when its ref is put on two at once",
      status: { until: "createEventListener 2", fails: "expected 1 to be 2" },
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second] = [box(), box()];
        const seen: Event[] = [];
        const ref = mount(() => library.createEventListener(ping, (event) => seen.push(event)));
        ref(first);
        ref(second);
        flush();
        fire(first);
        fire(second);
        expect(seen.length).toBe(2);
      },
    },
    {
      id: "createEventListener.ref.element-removed",
      says: "hears nothing from its element once the branch that rendered it is gone, while its own owner lives",
      status: { until: "createEventListener 3", fails: "expected 1 to be +0" },
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = box();
        const seen: Event[] = [];
        const ref = mount(() => library.createEventListener(ping, (event) => seen.push(event)));
        const leave = createRoot((dispose) => {
          createEffect(
            () => undefined,
            () => ref(element),
          );
          return dispose;
        });
        flush();
        leave();
        element.remove();
        flush();
        fire(element);
        expect(seen.length).toBe(0);
      },
    },
  ],
};

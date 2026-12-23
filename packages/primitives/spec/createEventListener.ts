import { createRoot } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { fire, listenerEntries, ping } from "#/spec/listener-checks.ts";

function box(): HTMLElement {
  const element = document.createElement("div");
  document.body.append(element);
  return element;
}

function branch(render: () => void): () => void {
  return createRoot((dispose) => {
    render();
    return dispose;
  });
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
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = box();
        const selves: unknown[] = [];
        const ref = mount(() =>
          library.createEventListener(ping, function () {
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
      says: "moves the listener when its ref's element gives way to another",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second] = [box(), box()];
        const seen: unknown[] = [];
        const ref = mount(() =>
          library.createEventListener(ping, (event) => seen.push(event.target)),
        );
        const leave = branch(() => ref(first));
        flush();
        fire(first);
        leave();
        branch(() => ref(second));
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
      says: "listens on every element its ref is on, put there at once or later",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second, later] = [box(), box(), box()];
        const seen: Event[] = [];
        const ref = mount(() => library.createEventListener(ping, (event) => seen.push(event)));
        branch(() => ref(first));
        branch(() => ref(second));
        flush();
        fire(first);
        fire(second);
        expect(seen.length).toBe(2);
        branch(() => ref(later));
        flush();
        for (const element of [first, second, later]) fire(element);
        expect(seen.length).toBe(5);
      },
    },
    {
      id: "createEventListener.ref.element-removed",
      says: "hears nothing from its element once the branch that rendered it is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = box();
        const seen: Event[] = [];
        const ref = mount(() => library.createEventListener(ping, (event) => seen.push(event)));
        const leave = branch(() => ref(element));
        flush();
        leave();
        element.remove();
        flush();
        fire(element);
        expect(seen.length).toBe(0);
      },
    },
    {
      id: "createEventListener.ref.handed-over",
      says: "keeps listening on an element that one branch hands to the next, until no branch has it",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const kept = box();
        const seen: Event[] = [];
        const ref = mount(() => library.createEventListener(ping, (event) => seen.push(event)));
        const leaveFirst = branch(() => ref(kept));
        flush();
        const leaveSecond = branch(() => ref(kept));
        leaveFirst();
        flush();
        fire(kept);
        expect(seen.length).toBe(1);
        leaveSecond();
        flush();
        fire(kept);
        expect(seen.length).toBe(1);
      },
    },
    {
      id: "createEventListener.ref.no-branch",
      says: "moves the listener from the last element its ref got outside every branch to the next one it gets so",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second, rendered] = [box(), box(), box()];
        const seen: unknown[] = [];
        const ref = mount(() =>
          library.createEventListener(ping, (event) => seen.push(event.target)),
        );
        branch(() => ref(rendered));
        ref(first);
        flush();
        fire(first);
        ref(second);
        flush();
        for (const element of [first, second, rendered]) fire(element);
        const names = new Map<unknown, string>([
          [first, "first"],
          [second, "second"],
          [rendered, "rendered"],
        ]);
        expect(seen.map((target) => names.get(target))).toEqual(["first", "second", "rendered"]);
      },
    },
  ],
};

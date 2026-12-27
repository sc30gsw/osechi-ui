import { branch } from "#/spec/branch.ts";
import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";

function box(id: string, parent: ParentNode = document.body): HTMLElement {
  const element = document.createElement("div");
  element.id = id;
  parent.append(element);
  return element;
}

function field(id: string): HTMLInputElement {
  const element = document.createElement("input");
  element.id = id;
  element.setAttribute("aria-label", id);
  document.body.append(element);
  return element;
}

function send(target: EventTarget, type: string, pointerId = 1): void {
  const init = { bubbles: true, cancelable: true, composed: true };
  target.dispatchEvent(
    type.startsWith("pointer")
      ? new PointerEvent(type, { ...init, pointerId })
      : new MouseEvent(type, init),
  );
}

function press(down: EventTarget, up: EventTarget = down): void {
  send(down, "pointerdown");
  send(down, "mousedown");
  send(up, "pointerup");
  send(up, "mouseup");
}

function listenersAdded({ replaced }: PrimitiveBrowserEnv, during: () => void): number {
  const original = document.addEventListener.bind(document);
  let added = 0;
  const counting = (...args: Parameters<typeof original>) => {
    added += 1;
    original(...args);
  };
  const restore = replaced(document, "addEventListener", counting);
  try {
    during();
  } finally {
    restore();
  }
  return added;
}

function frame(id: string, parent: ParentNode = document.body): HTMLIFrameElement {
  const element = document.createElement("iframe");
  element.id = id;
  element.title = id;
  parent.append(element);
  return element;
}

async function enter(target: HTMLElement): Promise<void> {
  window.dispatchEvent(new FocusEvent("blur"));
  target.focus();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

export const createClickOutsideSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createClickOutside.press.completed-outside",
      says: "with events left out or null, runs once with the pointerup that completes a press outside, and not for a press inside",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const outside = box("outside");
        const calls: string[] = [];
        for (const events of [undefined, null]) {
          const ref = mount(() =>
            library.createClickOutside(
              (event) => calls.push(`${event.type} on ${(event.target as Element).id}`),
              events,
            ),
          );
          ref(inside);
        }
        flush();
        press(inside);
        expect(calls).toEqual([]);
        press(outside);
        expect(calls).toEqual(["pointerup on outside", "pointerup on outside"]);
      },
    },
    {
      id: "createClickOutside.press.half-outside",
      says: "with events left out, a press that crosses the edge either way or is cancelled runs nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const outside = box("outside");
        const calls: string[] = [];
        const ref = mount(() => library.createClickOutside(() => calls.push("outside")));
        ref(inside);
        flush();
        press(inside, outside);
        press(outside, inside);
        send(outside, "pointerdown");
        send(outside, "pointercancel");
        send(outside, "pointerup");
        expect(calls).toEqual([]);
        press(outside);
        expect(calls).toEqual(["outside"]);
      },
    },
    {
      id: "createClickOutside.events.listed",
      says: "with a list of events, each listed event outside runs the handler with that event, and no other event does",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const outside = box("outside");
        const seen: Event[] = [];
        const ref = mount(() =>
          library.createClickOutside((event) => seen.push(event), ["mousedown", "touchstart"]),
        );
        ref(inside);
        flush();
        press(inside);
        press(outside);
        expect(seen.map((event) => [event.type, event.target])).toEqual([["mousedown", outside]]);
      },
    },
    {
      id: "createClickOutside.events.any-name",
      says: "a list may name events that are not presses, such as keydown and focusin, and each one outside runs the handler with that event",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = field("inside");
        const outside = field("outside");
        const seen: string[] = [];
        const ref = mount(() =>
          library.createClickOutside(
            (event) =>
              seen.push(
                event instanceof KeyboardEvent
                  ? `${event.type} ${event.key} on ${(event.target as Element).id}`
                  : `${event.type} on ${(event.target as Element).id}`,
              ),
            ["keydown", "focusin"],
          ),
        );
        ref(inside);
        flush();
        for (const input of [inside, outside]) {
          input.focus();
          input.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
        }
        expect(seen).toEqual(["focusin on outside", "keydown Tab on outside"]);
      },
    },
    {
      id: "createClickOutside.events.live",
      says: "keeps its listeners when the events list is read again with the same names, and follows another name",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush, createSignal } = env;
        const outside = box("outside");
        const calls: string[] = [];
        const [names, setNames] = createSignal<("mousedown" | "mouseup")[]>(["mousedown"]);
        const ref = mount(() =>
          library.createClickOutside((event) => calls.push(event.type), names),
        );
        ref(box("inside"));
        flush();
        const added = listenersAdded(env, () => {
          setNames(["mousedown"]);
          flush();
        });
        expect(added).toBe(0);
        press(outside);
        setNames(["mouseup"]);
        flush();
        press(outside);
        expect(calls).toEqual(["mousedown", "mouseup"]);
      },
    },
    {
      id: "createClickOutside.events.listed-twice",
      says: "an event listed twice runs the handler once",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        const ref = mount(() =>
          library.createClickOutside((event) => calls.push(event.type), ["mousedown", "mousedown"]),
        );
        ref(box("inside"));
        flush();
        press(box("outside"));
        expect(calls).toEqual(["mousedown"]);
      },
    },
    {
      id: "createClickOutside.nodes.replace-ref",
      says: "with nodes, only the listed nodes are inside, not the ref's element, and an empty list leaves nothing inside",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const own = box("own");
        const listed = box("listed");
        const calls: string[] = [];
        const [nodes, setNodes] = createSignal<Element[]>([listed]);
        const ref = mount(() =>
          library.createClickOutside(
            (event) => calls.push((event.target as Element).id),
            null,
            nodes,
          ),
        );
        ref(own);
        flush();
        press(listed);
        press(own);
        expect(calls).toEqual(["own"]);
        setNodes([]);
        flush();
        press(listed);
        expect(calls).toEqual(["own", "listed"]);
      },
    },
    {
      id: "createClickOutside.nodes.missing-node",
      says: "runs nothing while a listed node is null or undefined, or while its ref has received no element",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const inside = box("inside");
        const outside = box("outside");
        const calls: string[] = [];
        const [last, setLast] = createSignal<Element | null | undefined>(null);
        mount(() =>
          library.createClickOutside(
            () => calls.push("nodes"),
            null,
            () => [inside, last()],
          ),
        );
        mount(() => library.createClickOutside(() => calls.push("ref")));
        press(outside);
        setLast(undefined);
        flush();
        press(outside);
        expect(calls).toEqual([]);
        setLast(inside);
        flush();
        press(outside);
        expect(calls).toEqual(["nodes"]);
      },
    },
    {
      id: "createClickOutside.handler.latest",
      says: "a handler that reads a signal sees its newest value, and the change adds no listener",
      status: "holds",
      env: "browser",
      check: (env) => {
        const { library, mount, flush, createSignal } = env;
        const outside = box("outside");
        const calls: string[] = [];
        const [name, setName] = createSignal("first");
        const ref = mount(() => library.createClickOutside(() => calls.push(name())));
        ref(box("inside"));
        flush();
        press(outside);
        const added = listenersAdded(env, () => {
          setName("second");
          flush();
        });
        press(outside);
        expect(added).toBe(0);
        expect(calls).toEqual(["first", "second"]);
      },
    },
    {
      id: "createClickOutside.enabled.live",
      says: "runs only while enabled is true, its default, and follows each change",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const outside = box("outside");
        const calls: string[] = [];
        const [enabled, setEnabled] = createSignal(false);
        const byDefault = mount(() => library.createClickOutside(() => calls.push("default")));
        byDefault(box("one"));
        const followed = mount(() =>
          library.createClickOutside(() => calls.push("followed"), null, null, enabled),
        );
        followed(box("two"));
        flush();
        press(outside);
        expect(calls.splice(0)).toEqual(["default"]);
        setEnabled(true);
        flush();
        press(outside);
        expect(calls.splice(0)).toEqual(["default", "followed"]);
        setEnabled(false);
        flush();
        press(outside);
        expect(calls).toEqual(["default"]);
      },
    },
    {
      id: "createClickOutside.capture.stopped-event",
      says: "an event an outside element stops in the bubble phase runs the handler with capture on, and not with it off or left out",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const stopper = box("stopper");
        for (const type of ["pointerup", "mousedown"]) {
          stopper.addEventListener(type, (event) => event.stopPropagation());
        }
        const calls: string[] = [];
        for (const events of [null, ["mousedown"]] as const) {
          for (const capture of [undefined, false, true]) {
            const ref = mount(() =>
              library.createClickOutside(
                (event) => calls.push(`${event.type}, capture ${capture}`),
                events,
                null,
                true,
                capture,
              ),
            );
            ref(box("inside"));
          }
        }
        flush();
        press(stopper);
        expect(calls).toEqual(["mousedown, capture true", "pointerup, capture true"]);
      },
    },
    {
      id: "createClickOutside.capture.stays-inside",
      says: "with capture on, a press inside runs nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const calls: string[] = [];
        for (const events of [null, ["mousedown"]] as const) {
          const ref = mount(() =>
            library.createClickOutside((event) => calls.push(event.type), events, null, true, true),
          );
          ref(inside);
        }
        flush();
        press(box("child", inside));
        expect(calls).toEqual([]);
        press(box("outside"));
        expect(calls).toEqual(["mousedown", "pointerup"]);
      },
    },
    {
      id: "createClickOutside.target.no-body",
      says: "runs nothing while the document has no body, with a ref or with nodes, and runs again once it is back",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const calls: string[] = [];
        for (const events of [null, ["mousedown"]] as const) {
          const ref = mount(() => library.createClickOutside(() => calls.push("ref"), events));
          ref(inside);
          mount(() => library.createClickOutside(() => calls.push("nodes"), events, [inside]));
        }
        flush();
        const { body, documentElement } = document;
        body.remove();
        try {
          press(documentElement);
          expect(calls).toEqual([]);
        } finally {
          documentElement.append(body);
        }
        press(documentElement);
        expect(calls.toSorted()).toEqual(["nodes", "nodes", "ref", "ref"]);
      },
    },
    {
      id: "createClickOutside.target.left-the-page",
      says: "an event whose target its own handler took off the page runs nothing",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const calls: string[] = [];
        for (const events of [null, ["mousedown"]] as const) {
          const ref = mount(() => library.createClickOutside(() => calls.push("outside"), events));
          ref(box("inside"));
        }
        flush();
        for (const type of ["mousedown", "pointerup"]) {
          const leaving = box("leaving");
          const wrapper = box("wrapper");
          wrapper.append(leaving);
          leaving.addEventListener(type, () => leaving.remove());
          if (type === "pointerup") send(leaving, "pointerdown");
          send(leaving, type);
        }
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createClickOutside.target.open-shadow-root",
      says: "content in an open shadow root counts as inside its host",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const host = box("host");
        const content = document.createElement("button");
        host.attachShadow({ mode: "open" }).append(content);
        const calls: string[] = [];
        for (const events of [null, ["mousedown"]] as const) {
          const ref = mount(() => library.createClickOutside(() => calls.push("outside"), events));
          ref(host);
        }
        flush();
        press(content);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createClickOutside.frame.takes-focus",
      says: "runs with the window's blur when a frame outside takes focus, whatever the events, and not for a frame inside, for a window that loses focus to no frame, or while enabled is false",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const inside = box("inside");
        const calls: string[] = [];
        const heard = (name: string) => (event: Event) => calls.push(`${name}: ${event.type}`);
        for (const [name, events] of [
          ["presses", null],
          ["listed", ["mousedown"]],
          ["none", []],
        ] as const) {
          mount(() => library.createClickOutside(heard(name), events))(inside);
        }
        mount(() => library.createClickOutside(heard("nodes"), null, [inside]));
        mount(() => library.createClickOutside(heard("missing"), null, [inside, null]));
        mount(() => library.createClickOutside(heard("off"), null, null, false))(inside);
        flush();
        await enter(frame("inner", inside));
        await enter(field("outside"));
        expect(calls).toEqual([]);
        await enter(frame("outer"));
        expect(calls.toSorted()).toEqual([
          "listed: blur",
          "nodes: blur",
          "none: blur",
          "presses: blur",
        ]);
      },
    },
    {
      id: "createClickOutside.frame.shadow-root",
      says: "finds a frame in open shadow roots, and counts one slotted into the element as inside it",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const host = box("host");
        const shadow = host.attachShadow({ mode: "open" });
        const inside = box("inside", shadow);
        inside.append(document.createElement("slot"));
        const calls: string[] = [];
        mount(() => library.createClickOutside((event) => calls.push(event.type), null, [inside]));
        flush();
        await enter(frame("slotted", host));
        expect(calls).toEqual([]);
        await enter(frame("beside", shadow));
        expect(calls).toEqual(["blur"]);
      },
    },
    {
      id: "createClickOutside.frame.disposed-before-the-look",
      says: "runs nothing for a frame when its owner is disposed in the task of the window's blur",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const calls: string[] = [];
        mount(() => library.createClickOutside((event) => calls.push(event.type)))(box("inside"));
        flush();
        const entered = enter(frame("outer"));
        unmount();
        await entered;
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createClickOutside.lifecycle.dispose",
      says: "after its owner is disposed nothing runs, with capture on or off",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, unmount }) => {
        const calls: string[] = [];
        for (const capture of [false, true]) {
          for (const events of [null, ["mousedown"]] as const) {
            const ref = mount(() =>
              library.createClickOutside(() => calls.push("outside"), events, null, true, capture),
            );
            ref(box("inside"));
          }
        }
        flush();
        const outside = box("outside");
        press(outside);
        expect(calls.splice(0)).toHaveLength(4);
        unmount();
        press(outside);
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createClickOutside.ref.element-removed",
      says: "runs nothing once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const inside = box("inside");
        const calls: string[] = [];
        const ref = mount(() => library.createClickOutside(() => calls.push("outside")));
        const leave = branch(() => ref(inside));
        flush();
        press(box("outside"));
        expect(calls.splice(0)).toEqual(["outside"]);
        leave();
        inside.remove();
        flush();
        press(box("outside"));
        expect(calls).toEqual([]);
      },
    },
    {
      id: "createClickOutside.server.no-browser-read",
      says: "reads no browser global while it is created on the server",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const made: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            made.push(library.createClickOutside(() => undefined));
            made.push(
              library.createClickOutside(
                () => undefined,
                ["mousedown"],
                () => [null],
              ),
            );
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(made.map((ref) => typeof ref)).toEqual(["function", "function"]);
      },
    },
  ],
};

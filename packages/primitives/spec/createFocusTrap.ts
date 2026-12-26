import { createEffect, createRenderEffect } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function appendHtml(markup: string): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.innerHTML = markup;
  const element = wrapper.firstElementChild;
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Expected HTMLElement from markup: ${markup}`);
  }
  document.body.append(element);
  return element;
}

function makeButton(id: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.id = id;
  el.textContent = id;
  document.body.append(el);
  return el;
}

function pressTab(shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent("keydown", {
    key: "Tab",
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  document.activeElement?.dispatchEvent(event);
  return event;
}

function spyFocus(element: HTMLElement): number[] {
  const calls: number[] = [];
  const original = element.focus.bind(element);
  element.focus = (...args: Parameters<HTMLElement["focus"]>) => {
    calls.push(1);
    original(...args);
  };
  return calls;
}

export const createFocusTrapSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFocusTrap.initial.autofocus-priority",
      says: "on the next task, initial focus follows descendant data-autofocus, then first tabbable child, then focusable child, then container",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const cases: readonly { markup: string; expected: string }[] = [
          {
            markup: `<div id="plain-trap" tabindex="-1"><button id="skip" type="button" tabindex="-1">Skip</button><input id="tabbable" /></div>`,
            expected: "tabbable",
          },
          {
            markup: `<div id="nonfocus-trap" data-autofocus><button id="first" type="button">First</button><input id="descendant" data-autofocus /></div>`,
            expected: "descendant",
          },
          {
            markup: `<div id="prog-trap"><span id="only" tabindex="-1">Only</span></div>`,
            expected: "only",
          },
          {
            markup: `<div id="empty-trap" tabindex="-1"><span>Text</span></div>`,
            expected: "empty-trap",
          },
        ];
        const seen: string[] = [];
        try {
          for (const item of cases) {
            const container = appendHtml(item.markup);
            const before = document.activeElement;
            const ref = mount(() => library.createFocusTrap());
            ref(container);
            flush();
            expect(document.activeElement).toBe(before);
            await nextTask();
            seen.push(document.activeElement?.id || "none");
            unmount();
            container.remove();
          }
          expect(seen).toEqual(cases.map((item) => item.expected));
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.autofocus-container",
      says: "focuses the trap container itself when it is focusable and marked data-autofocus",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const container = appendHtml(
          `<div id="marked-trap" role="dialog" tabindex="-1" data-autofocus><input id="child" /></div>`,
        );
        try {
          const ref = mount(() => library.createFocusTrap());
          ref(container);
          flush();
          await nextTask();
          expect(document.activeElement?.id).toBe("marked-trap");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.moved-meanwhile",
      says: "leaves focus on another element inside that it moved to before the next task, and moves it to the first stop when it stayed or went outside",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const outside = makeButton("outside");
        const other = makeButton("other");
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        const second = container.querySelector("#b") as HTMLButtonElement;
        try {
          const [active, setActive] = createSignal(false);
          const ref = mount(() => library.createFocusTrap(active));
          ref(container);
          flush();
          const seen: (string | undefined)[] = [];
          for (const [from, to] of [
            [outside, second],
            [second, second],
            [outside, other],
          ]) {
            from.focus();
            setActive(true);
            flush();
            to.focus();
            await nextTask();
            seen.push(document.activeElement?.id);
            setActive(false);
            flush();
          }
          expect(seen).toEqual(["b", "a", "a"]);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.moved-by-the-same-update",
      says: "leaves focus on the element inside that an effect of the update that turned it on focused, created before the trap or after it",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount, createSignal }) => {
        const outside = makeButton("outside");
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        const second = container.querySelector("#b") as HTMLButtonElement;
        try {
          const seen: (string | undefined)[] = [];
          for (const effectFirst of [true, false]) {
            outside.focus();
            const [active, setActive] = createSignal(false);
            const focusSecond = () =>
              createEffect(active, (on) => {
                if (on) second.focus();
              });
            const ref = mount(() => {
              if (effectFirst) focusSecond();
              const given = library.createFocusTrap(active);
              if (!effectFirst) focusSecond();
              return given;
            });
            ref(container);
            flush();
            setActive(true);
            flush();
            await nextTask();
            seen.push(document.activeElement?.id);
            unmount();
          }
          expect(seen).toEqual(["b", "b"]);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.moved-as-it-renders",
      says: "leaves focus on the element inside that an effect of the update that rendered the container focused",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const outside = makeButton("outside");
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        container.remove();
        const second = container.querySelector("#b") as HTMLButtonElement;
        try {
          outside.focus();
          const [opened, setOpened] = createSignal(false);
          mount(() => {
            const ref = library.createFocusTrap();
            createRenderEffect(opened, (open) => {
              if (!open) return;
              document.body.append(container);
              ref(container);
            });
            createEffect(opened, (open) => {
              if (open) second.focus();
            });
          });
          flush();
          setOpened(true);
          flush();
          await nextTask();
          expect(document.activeElement?.id).toBe("b");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.focus-already-in-a-clone",
      says: "takes focus that is already inside when it turns on, also when its ref got the container as a clone of a template not yet on the page",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const template = document.createElement("template");
        template.innerHTML = `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`;
        const container = template.content.firstElementChild?.cloneNode(true) as HTMLElement;
        try {
          expect(container.ownerDocument, "the document of the clone").not.toBe(document);
          const [active, setActive] = createSignal(false);
          mount(() => library.createFocusTrap(active))(container);
          document.body.append(container);
          flush();
          document.getElementById("b")?.focus();
          setActive(true);
          flush();
          await nextTask();
          expect(document.activeElement?.id).toBe("a");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.cancels-on-deactivate",
      says: "cancels pending initial focus when active becomes false before the next task",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const outside = makeButton("outside");
        const container = appendHtml(`<div><input id="inside" data-autofocus /></div>`);
        try {
          outside.focus();
          const [active, setActive] = createSignal(true);
          const ref = mount(() => library.createFocusTrap(active));
          ref(container);
          flush();
          setActive(false);
          flush();
          await nextTask();
          expect(document.activeElement).toBe(outside);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.cancels-on-ref-move",
      says: "cancels pending focus on the previous node when the ref moves to another node",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const outside = makeButton("outside");
        const first = appendHtml(`<div><input id="first" data-autofocus /></div>`);
        const second = appendHtml(`<div><input id="second" data-autofocus /></div>`);
        const firstInput = first.querySelector("#first") as HTMLInputElement;
        const firstCalls = spyFocus(firstInput);
        try {
          outside.focus();
          const ref = mount(() => library.createFocusTrap());
          ref(first);
          flush();
          const observed: (Element | null)[] = [];
          setTimeout(() => observed.push(document.activeElement), 0);
          ref(second);
          flush();
          await nextTask();
          expect(observed).toEqual([outside]);
          expect(firstCalls).toEqual([]);
          expect(document.activeElement?.id).toBe("second");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.reactivates-same-node",
      says: "uses only the new activation timer when the same node is deactivated and reactivated",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const outside = makeButton("outside");
        const container = appendHtml(`<div><input id="inside" data-autofocus /></div>`);
        const insideInput = container.querySelector("#inside") as HTMLInputElement;
        const insideCalls = spyFocus(insideInput);
        try {
          outside.focus();
          const [active, setActive] = createSignal(true);
          const ref = mount(() => library.createFocusTrap(active));
          ref(container);
          flush();
          const observed: (Element | null)[] = [];
          setTimeout(() => observed.push(document.activeElement), 0);
          setActive(false);
          flush();
          setActive(true);
          flush();
          await nextTask();
          expect(observed).toEqual([outside]);
          expect(insideCalls).toHaveLength(1);
          expect(document.activeElement?.id).toBe("inside");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.skips-after-unmount",
      says: "does not focus the trap after its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const container = appendHtml(`<div><input id="inside" data-autofocus /></div>`);
        const inside = container.querySelector("#inside") as HTMLInputElement;
        const calls = spyFocus(inside);
        try {
          const ref = mount(() => library.createFocusTrap());
          ref(container);
          flush();
          unmount();
          await nextTask();
          expect(calls).toEqual([]);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.initial.late-ref-attach",
      says: "focuses an active trap when its ref is attached after mount",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const container = appendHtml(`<div><input id="late" data-autofocus /></div>`);
        try {
          const ref = mount(() => library.createFocusTrap());
          await nextTask();
          ref(container);
          flush();
          await nextTask();
          expect(document.activeElement?.id).toBe("late");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.focus.leaves-by-click-or-script",
      says: "lets a script put focus outside, leaves Tab from there to the browser, and holds Tab again once focus is inside",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        const outside = makeButton("outside");
        try {
          const ref = mount(() => library.createFocusTrap());
          ref(container);
          flush();
          await nextTask();
          outside.focus();
          await nextTask();
          expect(document.activeElement).toBe(outside);
          expect(pressTab().defaultPrevented).toBe(false);
          expect(document.activeElement).toBe(outside);
          (container.querySelector("#b") as HTMLButtonElement).focus();
          expect(pressTab().defaultPrevented).toBe(true);
          expect(document.activeElement?.id).toBe("a");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.tab.stays-inside",
      says: "moves focus to the next stop on Tab and the previous one on Shift+Tab, wraps at both ends, and leaves a Tab whose default is prevented alone",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        makeButton("before");
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        makeButton("after");
        try {
          const ref = mount(() => library.createFocusTrap());
          ref(container);
          flush();
          await nextTask();
          const seen: (string | undefined)[] = [];
          for (const shiftKey of [false, false, true, true]) {
            pressTab(shiftKey);
            seen.push(document.activeElement?.id);
          }
          expect(seen).toEqual(["b", "a", "b", "a"]);
          container.addEventListener("keydown", (event) => event.preventDefault());
          pressTab();
          expect(document.activeElement?.id).toBe("a");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.nested.innermost-holds-tab",
      says: "for nested active traps, the innermost one that holds focus holds Tab, whichever was turned on last, and turning it off gives Tab to the outer trap",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const outer = appendHtml(
          `<div><button id="outer-a" type="button">Outer A</button><div id="inner"><button id="inner-a" type="button">Inner A</button><button id="inner-b" type="button">Inner B</button></div><button id="outer-b" type="button">Outer B</button></div>`,
        );
        const inner = outer.querySelector("#inner") as HTMLElement;
        const lastInside = outer.querySelector("#inner-b") as HTMLButtonElement;
        try {
          const [innerActive, setInnerActive] = createSignal(true);
          const innerRef = mount(() => library.createFocusTrap(innerActive));
          innerRef(inner);
          flush();
          await nextTask();
          const outerRef = mount(() => library.createFocusTrap());
          outerRef(outer);
          flush();
          await nextTask();
          lastInside.focus();
          pressTab();
          expect(document.activeElement?.id).toBe("inner-a");
          setInnerActive(false);
          flush();
          lastInside.focus();
          pressTab();
          expect(document.activeElement?.id).toBe("outer-b");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.active.default-and-inactive",
      says: "defaults active to true, and when active is false neither moves initial focus nor holds Tab",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const container = appendHtml(
          `<div><button id="inside" type="button">Inside</button></div>`,
        );
        const outside = makeButton("outside");
        const inside = container.querySelector("#inside") as HTMLButtonElement;
        try {
          outside.focus();
          const inactiveRef = mount(() => library.createFocusTrap(false));
          inactiveRef(container);
          flush();
          await nextTask();
          expect(document.activeElement).toBe(outside);
          inside.focus();
          expect(pressTab().defaultPrevented).toBe(false);
          unmount();
          outside.focus();
          const defaultRef = mount(() => library.createFocusTrap());
          defaultRef(container);
          flush();
          await nextTask();
          expect(document.activeElement).toBe(inside);
          expect(pressTab().defaultPrevented).toBe(true);
          expect(document.activeElement).toBe(inside);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.server.no-browser-read",
      says: "reads no browser global during server rendering and returns a ref setter without attaching",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const result: { isFunction: boolean } = { isFunction: false };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            const ref = library.createFocusTrap(() => true);
            result.isFunction = typeof ref === "function";
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(result.isFunction).toBe(true);
      },
    },
  ],
};

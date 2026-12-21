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
      status: { until: "createFocusTrap 1", fails: "expected 'child' to be 'marked-trap'" },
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
      id: "createFocusTrap.focus.brings-back-from-outside-without-preventing-tab",
      says: "brings focus back to the first stop from after and last stop from before while leaving Tab unprevented",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const before = makeButton("before");
        const container = appendHtml(
          `<div><button id="a" type="button">A</button><button id="b" type="button">B</button></div>`,
        );
        const after = makeButton("after");
        try {
          const ref = mount(() => library.createFocusTrap());
          ref(container);
          flush();
          await nextTask();
          const a = container.querySelector("#a") as HTMLButtonElement;
          const b = container.querySelector("#b") as HTMLButtonElement;
          const tabEvent = new KeyboardEvent("keydown", {
            key: "Tab",
            bubbles: true,
            cancelable: true,
          });
          a.dispatchEvent(tabEvent);
          expect(tabEvent.defaultPrevented).toBe(false);
          after.focus();
          expect(document.activeElement).toBe(a);
          b.focus();
          before.focus();
          expect(document.activeElement).toBe(b);
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.stack.last-activated-guards",
      says: "for nested active traps, the last activated trap guards focus and releasing it resumes the outer trap",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, createSignal }) => {
        const before = makeButton("before");
        const outer = appendHtml(
          `<div><button id="outer-a" type="button">Outer A</button><div id="inner"><button id="inner-a" type="button">Inner A</button><button id="inner-b" type="button">Inner B</button></div><button id="outer-b" type="button">Outer B</button></div>`,
        );
        const after = makeButton("after");
        const inner = outer.querySelector("#inner") as HTMLElement;
        try {
          const [innerActive, setInnerActive] = createSignal(true);
          const outerRef = mount(() => library.createFocusTrap());
          outerRef(outer);
          flush();
          await nextTask();
          const innerRef = mount(() => library.createFocusTrap(innerActive));
          innerRef(inner);
          flush();
          await nextTask();
          after.focus();
          expect(document.activeElement?.id).toBe("inner-a");
          before.focus();
          expect(document.activeElement?.id).toBe("inner-b");
          setInnerActive(false);
          flush();
          after.focus();
          expect(document.activeElement?.id).toBe("outer-a");
        } finally {
          document.body.replaceChildren();
        }
      },
    },
    {
      id: "createFocusTrap.active.default-and-inactive",
      says: "defaults active to true, and when active is false neither moves initial focus nor pulls outside focus back",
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
          outside.focus();
          expect(document.activeElement).toBe(outside);
          unmount();
          outside.focus();
          const defaultRef = mount(() => library.createFocusTrap());
          defaultRef(container);
          flush();
          await nextTask();
          expect(document.activeElement).toBe(inside);
          outside.focus();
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

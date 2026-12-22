import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import type { FocusReturnOptions } from "#/src/index.ts";

type BrowserEntry = Extract<PrimitiveSpec["entries"][number], { readonly env: "browser" }>;
type BrowserEnv = Parameters<BrowserEntry["check"]>[0];

type Page = {
  readonly trigger: HTMLButtonElement;
  readonly other: HTMLInputElement;
  readonly surface: HTMLElement;
  readonly inside: HTMLButtonElement;
};

function withAPage(run: (page: Page) => void): void {
  const element = <K extends "button" | "input" | "div">(tag: K, parent: Element) =>
    parent.appendChild(document.createElement(tag));
  const stage = element("div", document.body);
  const trigger = element("button", stage);
  const other = element("input", stage);
  const surface = element("div", stage);
  const inside = element("button", surface);
  try {
    run({ trigger, other, surface, inside });
  } finally {
    stage.remove();
  }
}

function focusReturn(
  { library, mount, flush, createSignal }: BrowserEnv,
  options?: Omit<FocusReturnOptions, "opened">,
) {
  const [opened, setOpened] = createSignal(false);
  const returnFocus = mount(() => library.createFocusReturn({ opened, ...options }));
  const set = (next: boolean) => {
    setOpened(next);
    flush();
  };
  return {
    returnFocus,
    openFrom: (opener: HTMLElement) => {
      opener.focus();
      set(true);
    },
    close: () => set(false),
  };
}

const focused = () => document.activeElement;

function loseFocusFrom(element: HTMLElement): void {
  element.focus();
  element.blur();
}

export const createFocusReturnSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFocusReturn.close.returns-from-the-body",
      says: "gives focus back, by default, to the element that had it when the surface opened, when closing took the focused element away",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, other, surface, inside }) => {
          const { openFrom, close } = focusReturn(env);
          for (const opener of [trigger, other]) {
            openFrom(opener);
            surface.append(inside);
            inside.focus();
            inside.remove();
            expect(focused()).toBe(document.body);
            close();
            expect(focused()).toBe(opener);
          }
        });
      },
    },
    {
      id: "createFocusReturn.close.returns-from-the-surface",
      says: "gives focus back when it is still inside the element given as surface, which stays on the page",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, surface, inside }) => {
          const { openFrom, close } = focusReturn(env, { surface: () => surface });
          openFrom(trigger);
          inside.focus();
          close();
          expect(focused()).toBe(trigger);
        });
      },
    },
    {
      id: "createFocusReturn.close.needs-the-surface",
      says: "leaves focus where it is inside a surface that stays on the page and is not given as surface",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, inside }) => {
          const { openFrom, close } = focusReturn(env);
          openFrom(trigger);
          inside.focus();
          close();
          expect(focused()).toBe(inside);
        });
      },
    },
    {
      id: "createFocusReturn.close.leaves-focus-the-user-moved",
      says: "leaves focus on an element outside the surface that the user moved it to before the close",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, other, surface, inside }) => {
          const { openFrom, close } = focusReturn(env, { surface: () => surface });
          openFrom(trigger);
          inside.focus();
          other.focus();
          close();
          expect(focused()).toBe(other);
        });
      },
    },
    {
      id: "createFocusReturn.close.returns-at-once",
      says: "gives focus back in the flush that closes the surface and starts no timer",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, inside }) => {
          const started: unknown[] = [];
          const restore = env.replaced(window, "setTimeout", ((...args: unknown[]) =>
            started.push(args)) as unknown as typeof window.setTimeout);
          try {
            const { openFrom, close } = focusReturn(env);
            openFrom(trigger);
            loseFocusFrom(inside);
            close();
            expect(focused()).toBe(trigger);
            expect(started).toEqual([]);
          } finally {
            restore();
          }
        });
      },
    },
    {
      id: "createFocusReturn.option.off-returns-nothing",
      says: "leaves focus alone at the close while shouldReturnFocus is false, and returnFocus still gives it back",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, inside }) => {
          const { openFrom, close, returnFocus } = focusReturn(env, { shouldReturnFocus: false });
          openFrom(trigger);
          loseFocusFrom(inside);
          close();
          expect(focused()).toBe(document.body);
          returnFocus();
          expect(focused()).toBe(trigger);
        });
      },
    },
    {
      id: "createFocusReturn.option.read-at-close",
      says: "reads shouldReturnFocus when the surface closes, and a change of it alone moves no focus and forgets nothing",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, inside }) => {
          const [shouldReturnFocus, setShouldReturnFocus] = env.createSignal(false);
          const option = (next: boolean) => {
            setShouldReturnFocus(next);
            env.flush();
          };
          const { openFrom, close } = focusReturn(env, { shouldReturnFocus });
          openFrom(trigger);
          loseFocusFrom(inside);
          close();
          option(true);
          expect(focused()).toBe(document.body);
          openFrom(trigger);
          inside.focus();
          option(false);
          option(true);
          inside.blur();
          close();
          expect(focused()).toBe(trigger);
        });
      },
    },
    {
      id: "createFocusReturn.open.equal-value-is-no-change",
      says: "acts only when opened changes: an accessor that runs again to the same value neither remembers again nor moves focus",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        withAPage(({ trigger, inside }) => {
          const [app, setApp] = createSignal({ opened: false, draft: "" });
          const set = (next: { opened: boolean; draft: string }) => {
            setApp(next);
            flush();
          };
          mount(() => library.createFocusReturn({ opened: () => app().opened }));
          trigger.focus();
          set({ opened: true, draft: "" });
          inside.focus();
          set({ opened: true, draft: "typed inside" });
          inside.blur();
          set({ opened: false, draft: "typed inside" });
          expect(focused()).toBe(trigger);
          trigger.blur();
          set({ opened: false, draft: "typed later" });
          expect(focused()).toBe(document.body);
        });
        withAPage(({ trigger }) => {
          const [app, setApp] = createSignal({ opened: true, draft: "" });
          mount(() => library.createFocusReturn({ opened: () => app().opened }));
          trigger.focus();
          setApp({ opened: true, draft: "typed before any change" });
          flush();
          trigger.blur();
          setApp({ opened: false, draft: "typed before any change" });
          flush();
          expect(focused()).toBe(document.body);
        });
      },
    },
    {
      id: "createFocusReturn.open.nothing-before-the-first-change",
      says: "does nothing when it is created: a surface open from the start remembers no element, and closing it moves no focus",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        withAPage(({ trigger }) => {
          const [opened, setOpened] = createSignal(true);
          trigger.focus();
          const returnFocus = mount(() => library.createFocusReturn({ opened }));
          expect(focused()).toBe(trigger);
          trigger.blur();
          setOpened(false);
          flush();
          returnFocus();
          expect(focused()).toBe(document.body);
        });
      },
    },
    {
      id: "createFocusReturn.open.remembers-in-a-shadow-root",
      says: "remembers the focused element inside an open shadow root, not only its host",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ surface, inside }) => {
          const host = document.createElement("div");
          surface.before(host);
          const root = host.attachShadow({ mode: "open" });
          const opener = root.appendChild(document.createElement("button"));
          const { openFrom, close } = focusReturn(env);
          openFrom(opener);
          loseFocusFrom(inside);
          close();
          expect(root.activeElement).toBe(opener);
        });
      },
    },
    {
      id: "createFocusReturn.command.focuses-without-scrolling",
      says: "returns a function that focuses the remembered element at once, wherever focus is, without scrolling to it",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, other, surface }) => {
          surface.style.height = "4000px";
          const { openFrom, returnFocus } = focusReturn(env);
          openFrom(trigger);
          other.focus();
          window.scrollTo(0, 3000);
          const scrolled = window.scrollY;
          expect(scrolled).toBeGreaterThan(0);
          returnFocus();
          expect([focused(), window.scrollY]).toEqual([trigger, scrolled]);
          window.scrollTo(0, 0);
        });
      },
    },
    {
      id: "createFocusReturn.command.nothing-to-focus",
      says: "moves no focus and throws nothing when no element is remembered or the remembered one has left the page",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, other }) => {
          const { openFrom, close, returnFocus } = focusReturn(env);
          other.focus();
          returnFocus();
          expect(focused()).toBe(other);
          openFrom(trigger);
          trigger.remove();
          close();
          expect(focused()).toBe(document.body);
          other.focus();
          returnFocus();
          expect(focused()).toBe(other);
        });
      },
    },
    {
      id: "createFocusReturn.lifecycle.nothing-after-dispose",
      says: "moves no focus once its owner is disposed, at a close or through returnFocus",
      status: "holds",
      env: "browser",
      check: (env) => {
        withAPage(({ trigger, inside }) => {
          const { openFrom, close, returnFocus } = focusReturn(env);
          openFrom(trigger);
          loseFocusFrom(inside);
          env.unmount();
          close();
          returnFocus();
          expect(focused()).toBe(document.body);
        });
      },
    },
    {
      id: "createFocusReturn.server.no-browser-read",
      says: "reads no browser global while the server renders, and returnFocus called there does nothing",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            library.createFocusReturn({ opened: true, surface: () => undefined })();
            return "";
          });
        });
        expect(touched).toEqual([]);
      },
    },
  ],
};

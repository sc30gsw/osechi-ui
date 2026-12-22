import { expect } from "vite-plus/test";
import { fakeMatchMedia } from "#/spec/fake-match-media.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";

const query = "(prefers-reduced-motion: reduce)";

export const createReducedMotionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createReducedMotion.browser.reads-query-immediately",
      says: "reads (prefers-reduced-motion: reduce) immediately regardless of initialValue",
      status: "holds",
      env: "browser",
      check: ({ library, mount, unmount, replaced }) => {
        const on = fakeMatchMedia(replaced, true);
        try {
          const reduced = mount(() => library.createReducedMotion(false));
          expect(reduced()).toBe(true);
          expect(on.queries).toEqual([query]);
        } finally {
          on.restore();
        }
        unmount();
        const off = fakeMatchMedia(replaced, false);
        try {
          const reduced = mount(() => library.createReducedMotion(true));
          expect(reduced()).toBe(false);
          expect(off.queries).toEqual([query]);
        } finally {
          off.restore();
        }
      },
    },
    {
      id: "createReducedMotion.browser.follows-change-events",
      says: "updates reactively when the reduced-motion media query fires a change event",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, replaced, engineWait }) => {
        const media = fakeMatchMedia(replaced, false);
        try {
          const reduced = mount(() => library.createReducedMotion());
          expect(reduced()).toBe(false);
          media.emit(true);
          await expect.poll(reduced, engineWait).toBe(true);
          media.emit(false);
          await expect.poll(reduced, engineWait).toBe(false);
        } finally {
          media.restore();
        }
      },
    },
    {
      id: "createReducedMotion.missing-api.initial-value-read-once",
      says: "returns initialValue (default false, read once) when matchMedia is unavailable",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced, createSignal }) => {
        const [initial, setInitial] = createSignal(true);
        const restore = replaced(window, "matchMedia", undefined);
        try {
          const withDefault = mount(() => library.createReducedMotion());
          const withLiteral = mount(() => library.createReducedMotion(true));
          const withAccessor = mount(() => library.createReducedMotion(initial));
          setInitial(false);
          flush();
          expect([withDefault(), withLiteral(), withAccessor()]).toEqual([false, true, true]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createReducedMotion.error.security-error-falls-back",
      says: "falls back to initialValue (or false) without throwing when matchMedia throws SecurityError",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", () => {
          throw new DOMException("blocked", "SecurityError");
        });
        try {
          const withDefault = mount(() => library.createReducedMotion());
          const withTrue = mount(() => library.createReducedMotion(true));
          expect([withDefault(), withTrue()]).toEqual([false, true]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createReducedMotion.error.other-error-propagates",
      says: "propagates non-SecurityError exceptions thrown by matchMedia to the caller",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", () => {
          throw new TypeError("unexpected failure");
        });
        try {
          const value = mount(() => library.createReducedMotion(true));
          expect(() => value()).toThrow("unexpected failure");
        } finally {
          restore();
        }
      },
    },
    {
      id: "createReducedMotion.lifecycle.dispose-removes-listener",
      says: "stops following reduced-motion change events after the reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount, replaced, engineWait }) => {
        const media = fakeMatchMedia(replaced, false);
        try {
          const reduced = mount(() => library.createReducedMotion());
          expect(media.listenerCount()).toBe(1);
          media.emit(true);
          await expect.poll(reduced, engineWait).toBe(true);
          unmount();
          expect(media.listenerCount()).toBe(0);
          media.emit(false);
          flush();
          expect(reduced()).toBe(true);
        } finally {
          media.restore();
        }
      },
    },
    {
      id: "createReducedMotion.server.loading-value",
      says: "returns initialValue (or false) on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const result = { d: false, t: false };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            result.d = library.createReducedMotion()();
            result.t = library.createReducedMotion(true)();
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(result).toEqual({ d: false, t: true });
      },
    },
  ],
};

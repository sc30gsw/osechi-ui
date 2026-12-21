import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

export const createMediaQuerySpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMediaQuery.browser.reads-match-immediately",
      says: "in a client-rendered page, reads whether the query matches immediately regardless of initialValue",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const matching = mount(() => library.createMediaQuery("(min-width: 1px)", false));
        const missing = mount(() => library.createMediaQuery("(max-width: 1px)", true));
        expect([matching(), missing()]).toEqual([true, false]);
      },
    },
    {
      id: "createMediaQuery.missing-api.default-false",
      says: "returns false when matchMedia is unavailable and no initialValue is given",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", undefined);
        try {
          const matches = mount(() => library.createMediaQuery("(min-width: 1px)"));
          expect(matches()).toBe(false);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createMediaQuery.missing-api.initial-value-read-once",
      says: "returns initialValue (literal or accessor read once) when matchMedia is unavailable",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced, createSignal }) => {
        const [initial, setInitial] = createSignal(true);
        const restore = replaced(window, "matchMedia", undefined);
        try {
          const literal = mount(() => library.createMediaQuery("(min-width: 1px)", true));
          const accessed = mount(() => library.createMediaQuery("(min-width: 1px)", initial));
          setInitial(false);
          flush();
          expect([literal(), accessed()]).toEqual([true, true]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createMediaQuery.browser.follows-viewport-changes",
      says: "updates reactively when the viewport crosses the media query breakpoint",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, viewport, engineWait }) => {
        const wide = mount(() => library.createMediaQuery("(min-width: 600px)"));
        await viewport(400, 600);
        await expect.poll(wide, engineWait).toBe(false);
        await viewport(800, 600);
        await expect.poll(wide, engineWait).toBe(true);
        await viewport(400, 600);
        await expect.poll(wide, engineWait).toBe(false);
      },
    },
    {
      id: "createMediaQuery.query.reactive-switch",
      says: "reads the new query and stops following the old query when a reactive query accessor changes",
      status: "holds",
      env: "browser",
      check: async ({
        library,
        mount,
        flush,
        viewport,
        record,
        engineWait,
        witnessed,
        createSignal,
      }) => {
        const [query, setQuery] = createSignal("(min-width: 600px)");
        const matches = mount(() => library.createMediaQuery(query));
        await viewport(800, 600);
        await expect.poll(matches, engineWait).toBe(true);
        const oldChanges = record(window.matchMedia("(min-width: 600px)"), "change");
        setQuery("(max-width: 900px)");
        flush();
        expect(matches()).toBe(true);
        await viewport(400, 600);
        await witnessed(oldChanges, (seen) => seen.length > 0, "the old media query change");
        expect(matches()).toBe(true);
        await viewport(1000, 600);
        await expect.poll(matches, engineWait).toBe(false);
        setQuery("(min-width: 600px)");
        flush();
        expect(matches()).toBe(true);
      },
    },
    {
      id: "createMediaQuery.error.security-error-falls-back",
      says: "falls back to initialValue (or false) without throwing when matchMedia throws SecurityError",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", () => {
          throw new DOMException("blocked", "SecurityError");
        });
        try {
          const withDefault = mount(() => library.createMediaQuery("(min-width: 1px)"));
          const withTrue = mount(() => library.createMediaQuery("(min-width: 1px)", true));
          expect([withDefault(), withTrue()]).toEqual([false, true]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createMediaQuery.error.other-error-propagates",
      says: "propagates non-SecurityError exceptions thrown by matchMedia to the caller",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restore = replaced(window, "matchMedia", () => {
          throw new TypeError("unexpected failure");
        });
        try {
          const value = mount(() => library.createMediaQuery("(min-width: 1px)", true));
          expect(() => value()).toThrow("unexpected failure");
        } finally {
          restore();
        }
      },
    },
    {
      id: "createMediaQuery.lifecycle.dispose-removes-listener",
      says: "stops following media query changes after the reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount, viewport, record, engineWait, witnessed }) => {
        const wide = mount(() => library.createMediaQuery("(min-width: 600px)"));
        await viewport(800, 600);
        await expect.poll(wide, engineWait).toBe(true);
        const changes = record(window.matchMedia("(min-width: 600px)"), "change");
        unmount();
        await viewport(400, 600);
        await witnessed(changes, (seen) => seen.length > 0, "the media query change");
        expect(wide()).toBe(true);
      },
    },
    {
      id: "createMediaQuery.server.loading-value",
      says: "returns initialValue (or false) on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const result = { d: false, t: false };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            result.d = library.createMediaQuery("(min-width: 600px)")();
            result.t = library.createMediaQuery("(min-width: 600px)", true)();
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(result).toEqual({ d: false, t: true });
      },
    },
  ],
};

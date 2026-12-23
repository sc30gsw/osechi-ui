import { type Accessor, createEffect } from "solid-js";
import { expect } from "vite-plus/test";
import { nextTask } from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";

function reportsOf(visibility: Accessor<DocumentVisibilityState>): DocumentVisibilityState[] {
  const seen: DocumentVisibilityState[] = [];
  createEffect(visibility, (state) => {
    seen.push(state);
  });
  return seen;
}

function shownAs(
  state: DocumentVisibilityState,
  { replaced, flush }: Pick<PrimitiveBrowserEnv, "replaced" | "flush">,
): () => void {
  const restore = replaced(document, "visibilityState", state);
  document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  flush();
  return restore;
}

export const createDocumentVisibilitySpec: PrimitiveSpec = {
  entries: [
    {
      id: "createDocumentVisibility.read.at-once",
      says: "gives the document's visibility to the first effect that reads it, hidden in a hidden tab",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const shown = mount(() => reportsOf(library.createDocumentVisibility()));
        const restore = replaced(document, "visibilityState", "hidden");
        try {
          const hidden = mount(() => reportsOf(library.createDocumentVisibility()));
          expect([shown, hidden]).toEqual([["visible"], ["hidden"]]);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createDocumentVisibility.change.both-ways",
      says: "turns to hidden and back to visible as the document does",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const seen = env.mount(() => reportsOf(env.library.createDocumentVisibility()));
        for (const state of ["hidden", "visible"] as const) {
          const restore = shownAs(state, env);
          await nextTask();
          restore();
        }
        expect(seen).toEqual(["visible", "hidden", "visible"]);
      },
    },
    {
      id: "createDocumentVisibility.lifecycle.dispose",
      says: "follows nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const visibility = env.mount(() => env.library.createDocumentVisibility());
        expect(visibility()).toBe("visible");
        env.unmount();
        const restore = shownAs("hidden", env);
        try {
          await nextTask();
          expect(visibility()).toBe("visible");
        } finally {
          restore();
        }
      },
    },
    {
      id: "createDocumentVisibility.server.visible",
      says: "gives visible on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createDocumentVisibility()());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], ["visible"]]);
      },
    },
  ],
};

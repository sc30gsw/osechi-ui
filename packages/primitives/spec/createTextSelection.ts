import { type Accessor, createEffect } from "solid-js";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

type Reported = (Selection | null)[];

const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function reportsOf(selection: Accessor<Selection | null>): Reported {
  const seen: Reported = [];
  createEffect(selection, (value) => {
    seen.push(value);
  });
  return seen;
}

async function selectionChanges(target: EventTarget, init?: EventInit): Promise<void> {
  target.dispatchEvent(new Event("selectionchange", init));
  await nextTask();
}

function paragraph(): HTMLParagraphElement {
  const element = document.createElement("p");
  element.textContent = "Some text to select";
  document.body.append(element);
  return element;
}

export const createTextSelectionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createTextSelection.browser.reads-immediately",
      says: "in a client-rendered page, gives the document's selection as soon as it is created",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        document.getSelection()?.selectAllChildren(paragraph());
        const { selection, seen } = mount(() => {
          const selection = library.createTextSelection();
          return { selection, seen: reportsOf(selection) };
        });
        expect(seen).toEqual([document.getSelection()]);
        expect(selection()?.toString()).toBe("Some text to select");
      },
    },
    {
      id: "createTextSelection.events.every-change-reported",
      says: "reports every selection change, though the browser changes one Selection object in place",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, record, witnessed, engineWait }) => {
        const element = paragraph();
        document.getSelection()?.removeAllRanges();
        const changes = record(document, "selectionchange");
        const { selection, seen } = mount(() => {
          const selection = library.createTextSelection();
          return { selection, seen: reportsOf(selection) };
        });
        document.getSelection()?.selectAllChildren(element);
        await witnessed(changes, (events) => events.length > 0, "the selection of the paragraph");
        await expect.poll(() => seen.length - changes.length, engineWait).toBe(1);
        expect(selection()?.toString()).toBe("Some text to select");
        const selected = changes.length;
        document.getSelection()?.removeAllRanges();
        await witnessed(changes, (events) => events.length > selected, "the cleared selection");
        await expect.poll(() => seen.length - changes.length, engineWait).toBe(1);
        expect(selection()?.toString()).toBe("");
        expect(new Set(seen)).toEqual(new Set([document.getSelection()]));
      },
    },
    {
      id: "createTextSelection.events.stopped-not-reported",
      says: "does not report a selection change whose propagation a page handler stopped",
      status: {
        until: "createTextSelection 1",
        fails: "expected 3 to be 2",
      },
      env: "browser",
      check: async ({ library, mount }) => {
        const element = paragraph();
        const seen = mount(() => reportsOf(library.createTextSelection()));
        await selectionChanges(element, { bubbles: true });
        expect(seen).toHaveLength(2);
        element.addEventListener("selectionchange", (event) => event.stopPropagation());
        await selectionChanges(element, { bubbles: true });
        expect(seen.length).toBe(2);
      },
    },
    {
      id: "createTextSelection.missing-api.null",
      says: "gives null where the document has no getSelection or it gives none",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        for (const value of [undefined, () => null]) {
          const restore = replaced(document, "getSelection", value);
          try {
            const selection = mount(() => library.createTextSelection());
            expect(selection()).toBe(null);
          } finally {
            restore();
          }
        }
      },
    },
    {
      id: "createTextSelection.lifecycle.dispose-removes-listener",
      says: "reports nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount }) => {
        const seen = mount(() => reportsOf(library.createTextSelection()));
        await selectionChanges(document);
        expect(seen).toHaveLength(2);
        unmount();
        await selectionChanges(document);
        expect(seen).toHaveLength(2);
      },
    },
    {
      id: "createTextSelection.server.loading-value",
      says: "gives null on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: { value: Selection | null | undefined } = { value: undefined };
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.value = library.createTextSelection()();
            return "";
          });
        });
        expect(touched).toEqual([]);
        expect(read.value).toBe(null);
      },
    },
  ],
};

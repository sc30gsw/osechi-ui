import { type Accessor, createEffect } from "solid-js";
import { expect } from "vite-plus/test";
import {
  framePage,
  placed,
  shadowIn,
  stopsFocusEvents,
  withNoFocusout,
} from "#/spec/focus-page.ts";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { nextTask } from "#/spec/scroll.ts";

type Reported = (Element | null)[];

function reportsOf(active: Accessor<Element | null>): Reported {
  const seen: Reported = [];
  createEffect(active, (element) => {
    seen.push(element);
  });
  return seen;
}

export const createActiveElementSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createActiveElement.read.at-once",
      says: "gives the focused element as soon as it is created, and the body when nothing has focus",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        const nothing = mount(() => reportsOf(library.createActiveElement()));
        const button = placed("button");
        button.focus();
        const focused = mount(() => reportsOf(library.createActiveElement()));
        expect([nothing[0], focused]).toEqual([document.body, [button]]);
      },
    },
    {
      id: "createActiveElement.focus.moves",
      says: "follows focus from one element to another, and to the body when the focused element is blurred",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const [first, second] = [placed("button"), placed("button")];
        const active = mount(() => library.createActiveElement());
        first.focus();
        await expect.poll(active, engineWait).toBe(first);
        second.focus();
        await expect.poll(active, engineWait).toBe(second);
        second.blur();
        await expect.poll(active, engineWait).toBe(document.body);
      },
    },
    {
      id: "createActiveElement.focus.one-change-per-move",
      says: "changes once when Tab moves focus between two elements, with no body between the two",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, keyboard, record, witnessed }) => {
        const [first, second] = [placed("button"), placed("button")];
        first.focus();
        const seen = mount(() => reportsOf(library.createActiveElement()));
        const arrived = record(second, "focusin");
        await keyboard("{Tab}");
        await witnessed(arrived, (events) => events.length > 0, "focus on the second element");
        await nextTask();
        flush();
        expect(seen).toEqual([first, second]);
      },
    },
    {
      id: "createActiveElement.focus.into-a-frame",
      says: "gives the frame's element when focus moves into a frame",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const { frame, body } = framePage();
        const field = placed("input", body);
        const active = mount(() => library.createActiveElement());
        placed("button").focus();
        field.focus();
        await expect.poll(active, engineWait).toBe(frame);
      },
    },
    {
      id: "createActiveElement.focus.out-of-a-frame",
      says: "gives the body when a click on a place that takes no focus moves it out of a frame, which only the window hears",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait, click }) => {
        const { frame, body } = framePage();
        const field = placed("input", body);
        const emptyPlace = placed("p");
        emptyPlace.textContent = "a place that takes no focus";
        const active = mount(() => library.createActiveElement());
        placed("button").focus();
        field.focus();
        await expect.poll(active, engineWait).toBe(frame);
        await click(emptyPlace);
        await expect.poll(active, engineWait).toBe(document.body);
      },
    },
    {
      id: "createActiveElement.focus.stopped",
      says: "follows a move whose focus events a widget in the page stopped",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const widget = placed("div");
        const inner = placed("button", widget);
        stopsFocusEvents(widget);
        const active = mount(() => library.createActiveElement());
        inner.focus();
        await nextTask();
        flush();
        expect(active()?.tagName).toBe("BUTTON");
      },
    },
    {
      id: "createActiveElement.shadow.deep",
      says: "gives the focused element inside nested open shadow roots, by default and with deep on",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const inner = placed("button", shadowIn(shadowIn().root).root);
        const byDefault = mount(() => library.createActiveElement());
        const asked = mount(() => library.createActiveElement({ deep: true }));
        inner.focus();
        await expect.poll(byDefault, engineWait).toBe(inner);
        await expect.poll(asked, engineWait).toBe(inner);
      },
    },
    {
      id: "createActiveElement.shadow.shallow",
      says: "gives the shadow host with deep off",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const { host, root } = shadowIn();
        const inner = placed("button", root);
        const active = mount(() => library.createActiveElement({ deep: false }));
        inner.focus();
        await expect.poll(active, engineWait).toBe(host);
      },
    },
    {
      id: "createActiveElement.shadow.move-inside",
      says: "follows a move between two elements of one shadow root, which the document hears nothing of",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const { root } = shadowIn();
        const [first, second] = [placed("button", root), placed("button", root)];
        const active = mount(() => library.createActiveElement());
        first.focus();
        await expect.poll(active, engineWait).toBe(first);
        second.focus();
        await expect.poll(active, engineWait).toBe(second);
      },
    },
    {
      id: "createActiveElement.removal.in-the-page",
      says: "gives the body once the focused element is removed, in an engine that sends no focusout for it, by default and with triggerOnRemoval on",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        for (const options of [undefined, { triggerOnRemoval: true }]) {
          const button = placed("button");
          const active = mount(() => library.createActiveElement(options));
          button.focus();
          await expect.poll(active, engineWait).toBe(button);
          withNoFocusout(() => button.remove());
          await expect.poll(active, engineWait).toBe(document.body);
        }
      },
    },
    {
      id: "createActiveElement.removal.in-a-shadow-root",
      says: "gives the body once the focused element is removed from a shadow root, in an engine that sends no focusout for it",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const inner = placed("button", shadowIn().root);
        const active = mount(() => library.createActiveElement());
        inner.focus();
        await expect.poll(active, engineWait).toBe(inner);
        withNoFocusout(() => inner.remove());
        await expect.poll(active, engineWait).toBe(document.body);
      },
    },
    {
      id: "createActiveElement.removal.other-changes",
      says: "keeps the focused element while other nodes are added and removed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush }) => {
        const button = placed("button");
        button.focus();
        const seen = mount(() => reportsOf(library.createActiveElement()));
        const other = placed("div");
        await nextTask();
        other.remove();
        await nextTask();
        flush();
        expect(seen).toEqual([button]);
      },
    },
    {
      id: "createActiveElement.removal.off",
      says: "keeps a removed element with triggerOnRemoval off, where the engine sends no focusout for it",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const button = placed("button");
        const active = mount(() => library.createActiveElement({ triggerOnRemoval: false }));
        button.focus();
        await expect.poll(active, engineWait).toBe(button);
        withNoFocusout(() => button.remove());
        await nextTask();
        flush();
        expect(active()).toBe(button);
      },
    },
    {
      id: "createActiveElement.options.live",
      says: "reads the element again when deep changes",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, createSignal }) => {
        const { host, root } = shadowIn();
        const inner = placed("button", root);
        inner.focus();
        const [deep, setDeep] = createSignal(true);
        const active = mount(() => library.createActiveElement({ deep }));
        expect(active()).toBe(inner);
        setDeep(false);
        flush();
        expect(active()).toBe(host);
      },
    },
    {
      id: "createActiveElement.lifecycle.dispose",
      says: "follows nothing once its reactive owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, unmount }) => {
        const [first, second] = [placed("button"), placed("button")];
        first.focus();
        const active = mount(() => library.createActiveElement());
        expect(active()).toBe(first);
        unmount();
        second.focus();
        second.remove();
        await nextTask();
        flush();
        expect(active()).toBe(first);
      },
    },
    {
      id: "createActiveElement.server.loading-value",
      says: "gives null on the server without reading browser globals",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createActiveElement()());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [null]]);
      },
    },
  ],
};

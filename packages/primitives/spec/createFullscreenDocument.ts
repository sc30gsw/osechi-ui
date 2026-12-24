import { expect, onTestFinished } from "vite-plus/test";
import { placed } from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { fullscreenPage, standardNames, vendorNames } from "#/spec/fullscreen-page.ts";
import { nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

function mounted(env: PrimitiveBrowserEnv) {
  const { toggle, fullscreen } = env.mount(() => env.library.createFullscreenDocument());
  const shown = async () => {
    await nextTask();
    env.flush();
    return fullscreen();
  };
  return { toggle, shown };
}

export const createFullscreenDocumentSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFullscreenDocument.toggle.enter-and-leave",
      says: "shows the page fullscreen and turns fullscreen true, then leaves it and turns false",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { toggle, shown } = mounted(env);
        expect(await shown()).toBe(false);
        await toggle();
        expect([page.shown(), await shown()]).toEqual([document.documentElement, true]);
        await toggle();
        expect([page.shown(), await shown()]).toEqual([undefined, false]);
      },
    },
    {
      id: "createFullscreenDocument.toggle.an-element-is-fullscreen",
      says: "is false while an element is fullscreen, and toggle leaves that",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { toggle, shown } = mounted(env);
        page.enter(placed("div"));
        expect(await shown()).toBe(false);
        await toggle();
        expect(page.shown()).toBeUndefined();
      },
    },
    {
      id: "createFullscreenDocument.toggle.rejects",
      says: "rejects with the browser's error when the browser refuses, and stays false",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const refused = new TypeError("Permissions check failed");
        onTestFinished(
          env.replaced(Element.prototype, "requestFullscreen", function (this: Element) {
            page.refuse(this);
            return Promise.reject(refused);
          }),
        );
        const { toggle, shown } = mounted(env);
        await expect(toggle()).rejects.toBe(refused);
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenDocument.toggle.vendor-names",
      says: "enters, follows and leaves fullscreen where the browser has only a prefixed name for it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const names of [standardNames, ...vendorNames]) {
          const page = fullscreenPage(env, names);
          const { toggle, shown } = mounted(env);
          await toggle();
          expect([names.enter, page.shown(), await shown()]).toEqual([
            names.enter,
            document.documentElement,
            true,
          ]);
          await toggle();
          expect([names.exit, page.shown(), await shown()]).toEqual([names.exit, undefined, false]);
          env.unmount();
        }
      },
    },
    {
      id: "createFullscreenDocument.toggle.unsupported",
      says: "does nothing and rejects nothing where the browser has no fullscreen",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const none = { element: "noElement", enter: "noEnter", exit: "noExit" };
        fullscreenPage(env, { ...standardNames, ...none });
        const { toggle, shown } = mounted(env);
        await expect(toggle()).resolves.toBeUndefined();
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenDocument.follows.other-code",
      says: "follows fullscreen that Escape or other code starts and ends, and is false while an element is fullscreen over the page",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { shown } = mounted(env);
        page.enter(document.documentElement);
        expect(await shown()).toBe(true);
        page.enter(placed("div"));
        expect(await shown()).toBe(false);
        page.leave();
        expect(await shown()).toBe(true);
        page.leave();
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenDocument.follows.refused-inside",
      says: "stays true when the browser refuses to show an element of the page fullscreen",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { shown } = mounted(env);
        page.enter(document.documentElement);
        page.refuse(placed("div"));
        expect(await shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenDocument.follows.element-removed",
      says: "is true again once the element that was fullscreen over the page has left the page",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { shown } = mounted(env);
        const element = placed("div");
        page.enter(document.documentElement);
        page.enter(element);
        expect(await shown()).toBe(false);
        element.remove();
        page.leave();
        expect(await shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenDocument.mount.already-fullscreen",
      says: "is true at once on a page that is fullscreen already",
      status: "holds",
      env: "browser",
      check: async (env) => {
        fullscreenPage(env).enter(document.documentElement);
        expect(await mounted(env).shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenDocument.lifecycle.dispose",
      says: "hears nothing once its owner is disposed, and toggle does nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { toggle, shown } = mounted(env);
        env.unmount();
        await toggle();
        expect(page.shown()).toBeUndefined();
        page.enter(document.documentElement);
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenDocument.server.false",
      says: "is false on the server, where toggle does nothing, and reads no browser global there",
      status: "holds",
      env: "server",
      check: async (env) => {
        const toggled: Promise<void>[] = [];
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { toggle, fullscreen } = env.library.createFullscreenDocument();
          toggled.push(toggle());
          see(fullscreen());
        });
        await Promise.all(toggled);
        expect([touched, seen]).toEqual([[], [false]]);
      },
    },
  ],
};

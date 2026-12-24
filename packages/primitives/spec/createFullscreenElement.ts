import { expect, onTestFinished } from "vite-plus/test";
import { placed, shadowIn } from "#/spec/focus-page.ts";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { fullscreenPage, standardNames, vendorNames } from "#/spec/fullscreen-page.ts";
import { nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

function on(env: PrimitiveBrowserEnv, element: HTMLElement) {
  const { ref, toggle, fullscreen } = env.mount(() =>
    env.library.createFullscreenElement<HTMLElement>(),
  );
  ref(element);
  env.flush();
  const shown = async () => {
    await nextTask();
    env.flush();
    return fullscreen();
  };
  return { ref, toggle, shown };
}

export const createFullscreenElementSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createFullscreenElement.toggle.enter-and-leave",
      says: "shows the element fullscreen and turns fullscreen true, then leaves it and turns false",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { toggle, shown } = on(env, element);
        expect(await shown()).toBe(false);
        await toggle();
        expect([page.shown(), await shown()]).toEqual([element, true]);
        await toggle();
        expect([page.shown(), await shown()]).toEqual([undefined, false]);
      },
    },
    {
      id: "createFullscreenElement.toggle.another-is-fullscreen",
      says: "leaves fullscreen when another element is in it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { toggle, shown } = on(env, placed("div"));
        page.enter(placed("div"));
        await toggle();
        expect([page.shown(), await shown()]).toEqual([undefined, false]);
      },
    },
    {
      id: "createFullscreenElement.toggle.rejects",
      says: "rejects with the browser's error when the browser refuses, and stays false",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const refused = new TypeError("Permissions check failed");
        const element = placed("div");
        onTestFinished(
          env.replaced(Element.prototype, "requestFullscreen", function (this: Element) {
            page.refuse(this);
            return Promise.reject(refused);
          }),
        );
        const { toggle, shown } = on(env, element);
        await expect(toggle()).rejects.toBe(refused);
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenElement.toggle.vendor-names",
      says: "enters, follows and leaves fullscreen where the browser has only a prefixed name for it",
      status: "holds",
      env: "browser",
      check: async (env) => {
        for (const names of [standardNames, ...vendorNames]) {
          const page = fullscreenPage(env, names);
          const element = placed("div");
          const { toggle, shown } = on(env, element);
          await toggle();
          expect([names.enter, page.shown(), await shown()]).toEqual([names.enter, element, true]);
          page.refuse(element);
          await toggle();
          expect([names.exit, page.shown(), await shown()]).toEqual([names.exit, undefined, false]);
          env.unmount();
        }
      },
    },
    {
      id: "createFullscreenElement.toggle.video-on-a-phone",
      says: "opens a video in the browser's own player where only a video can be fullscreen",
      status: "holds",
      env: "browser",
      check: async (env) => {
        fullscreenPage(env, { ...standardNames, enter: "webkitEnterFullscreen" });
        const opened: Element[] = [];
        const video = placed("video");
        Object.assign(video, {
          webkitEnterFullscreen(this: Element) {
            opened.push(this);
          },
        });
        const { toggle } = on(env, video);
        await toggle();
        expect(opened).toEqual([video]);
      },
    },
    {
      id: "createFullscreenElement.toggle.unsupported",
      says: "does nothing and rejects nothing where the browser has no fullscreen",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const none = { element: "noElement", enter: "noEnter", exit: "noExit" };
        fullscreenPage(env, { ...standardNames, ...none });
        const { toggle, shown } = on(env, placed("div"));
        await expect(toggle()).resolves.toBeUndefined();
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenElement.follows.other-code",
      says: "follows fullscreen that Escape or other code starts and ends",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { shown } = on(env, element);
        page.enter(element);
        expect(await shown()).toBe(true);
        page.leave();
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenElement.follows.another-over-it",
      says: "is false while another element, inside it or beside it, is fullscreen over it, and true again after",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { shown } = on(env, element);
        page.enter(element);
        for (const over of [placed("div", element), placed("div")]) {
          page.enter(over);
          expect(await shown()).toBe(false);
          page.leave();
          expect(await shown()).toBe(true);
        }
      },
    },
    {
      id: "createFullscreenElement.follows.refused-inside",
      says: "stays true when the browser refuses to show an element inside it fullscreen",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { shown } = on(env, element);
        page.enter(element);
        page.refuse(placed("div", element));
        expect(await shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenElement.follows.shadow-root",
      says: "is true for an element inside a shadow root, though the page names the host",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const { host, root } = shadowIn();
        const element = placed("div", root);
        const { shown } = on(env, element);
        onTestFinished(env.replaced(root, "fullscreenElement", element));
        page.enter(host);
        expect(await shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenElement.ref.already-fullscreen",
      says: "is true once its ref receives an element that is fullscreen already",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        page.enter(element);
        expect(await on(env, element).shown()).toBe(true);
      },
    },
    {
      id: "createFullscreenElement.ref.moves",
      says: "follows and toggles the element its ref received last",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const [first, second] = [placed("div"), placed("div")];
        const { ref, toggle, shown } = on(env, first);
        page.enter(first);
        ref(second);
        expect(await shown()).toBe(false);
        page.leave();
        await toggle();
        expect([page.shown(), await shown()]).toEqual([second, true]);
      },
    },
    {
      id: "createFullscreenElement.ref.element-removed",
      says: "is false once its fullscreen element has left the page",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { shown } = on(env, element);
        page.enter(element);
        element.remove();
        page.leave();
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenElement.lifecycle.dispose",
      says: "hears nothing once its owner is disposed, and toggle does nothing",
      status: "holds",
      env: "browser",
      check: async (env) => {
        const page = fullscreenPage(env);
        const element = placed("div");
        const { toggle, shown } = on(env, element);
        env.unmount();
        await toggle();
        expect(page.shown()).toBeUndefined();
        page.enter(element);
        expect(await shown()).toBe(false);
      },
    },
    {
      id: "createFullscreenElement.server.false",
      says: "is false on the server, where toggle does nothing, and reads no browser global there",
      status: "holds",
      env: "server",
      check: async (env) => {
        const toggled: Promise<void>[] = [];
        const { touched, seen } = readOnTheServer(env, (see) => {
          const { toggle, fullscreen } = env.library.createFullscreenElement();
          toggled.push(toggle());
          see(fullscreen());
        });
        await Promise.all(toggled);
        expect([touched, seen]).toEqual([[], [false]]);
      },
    },
  ],
};

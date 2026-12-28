import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { mouse, placedArea, stopsPropagation, taskAfterFrame } from "#/spec/pointer.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createMousePositionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createMousePosition.position.follows-the-page",
      says: "is 0, 0 until the mouse moves, and then its position in the viewport, over any element",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const { x, y } = mount(() => library.createMousePosition());
        expect([x(), y()]).toEqual([0, 0]);
        mouse(document, "mousemove", [123, 456]);
        await expect.poll(() => [x(), y()], engineWait).toEqual([123, 456]);
        mouse(placedArea(), "mousemove", [50, 60]);
        await expect.poll(() => [x(), y()], engineWait).toEqual([50, 60]);
      },
    },
    {
      id: "createMousePosition.events.stopped",
      says: "hears a move that a widget stopped",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        const element = placedArea();
        stopsPropagation(element, ["mousemove"]);
        const { x, y } = mount(() => library.createMousePosition());
        mouse(element, "mousemove", [50, 60]);
        await expect.poll(() => [x(), y()], engineWait).toEqual([50, 60]);
      },
    },
    {
      id: "createMousePosition.lifecycle.dispose",
      says: "hears the page no more once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount, engineWait }) => {
        const { x, y } = mount(() => library.createMousePosition());
        mouse(document, "mousemove", [5, 6]);
        await expect.poll(() => [x(), y()], engineWait).toEqual([5, 6]);
        unmount();
        mouse(document, "mousemove", [123, 456]);
        await taskAfterFrame();
        expect([x(), y()]).toEqual([5, 6]);
      },
    },
    {
      id: "createMousePosition.server.initial-value",
      says: "is 0, 0 on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { x, y } = env.library.createMousePosition();
          see(x(), y());
        });
        expect(read).toEqual({ touched: [], seen: [0, 0] });
      },
    },
  ],
};

import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { sized, sizedEntries } from "#/spec/size-checks.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createResizeObserverSpec: PrimitiveSpec = {
  entries: [
    ...sizedEntries({
      unit: "createResizeObserver",
      create: (library, options) => {
        const [ref, rect] = library.createResizeObserver(options);
        return { ref, size: () => [rect().width, rect().height] };
      },
    }),
    {
      id: "createResizeObserver.report.position-of-the-content-box",
      says: "gives the position and edges of the content box beside the size of the box it watches",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const [ref, rect] = mount(() => library.createResizeObserver({ box: "border-box" }));
        ref(sized(120, 40));
        flush();
        await expect.poll(rect, engineWait).toEqual({
          x: 20,
          y: 10,
          width: 166,
          height: 66,
          top: 10,
          left: 20,
          bottom: 50,
          right: 140,
        });
      },
    },
    {
      id: "createResizeObserver.server.loading-value",
      says: "is all zeros on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          see(env.library.createResizeObserver({ box: "border-box" })[1]());
        });
        expect(read).toEqual({
          touched: [],
          seen: [{ x: 0, y: 0, width: 0, height: 0, top: 0, left: 0, bottom: 0, right: 0 }],
        });
      },
    },
  ],
};

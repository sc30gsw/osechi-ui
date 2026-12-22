import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { sizedEntries } from "#/spec/size-checks.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createElementSizeSpec: PrimitiveSpec = {
  entries: [
    ...sizedEntries({
      unit: "createElementSize",
      create: (library, options) => {
        const { ref, width, height } = library.createElementSize(options);
        return { ref, size: () => [width(), height()] };
      },
    }),
    {
      id: "createElementSize.server.loading-value",
      says: "is all zeros on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { width, height } = env.library.createElementSize({ box: "border-box" });
          see(width(), height());
        });
        expect(read).toEqual({ touched: [], seen: [0, 0] });
      },
    },
  ],
};

import type { PrimitiveSpec } from "#/spec/format.ts";
import { listenerEntries } from "#/spec/listener-checks.ts";

export const createWindowEventSpec: PrimitiveSpec = {
  entries: listenerEntries({
    unit: "createWindowEvent",
    listen: (library, type, listener, options) => {
      library.createWindowEvent(type, listener, options);
      return () => undefined;
    },
    targetOf: () => window,
  }),
};

import { Temporal as JsTemporal } from "@js-temporal/polyfill";
import { Temporal as TemporalPolyfill } from "temporal-polyfill/implementation";
import { afterAll, beforeAll, describe, vi } from "vite-plus/test";

export const temporals = [
  ["native Temporal", Temporal],
  ["temporal-polyfill", TemporalPolyfill],
  ["@js-temporal/polyfill", JsTemporal],
] as const;

export function onEveryTemporal(tests: () => void): void {
  describe.each(temporals)("on %s", (_, implementation) => {
    beforeAll(() => {
      vi.stubGlobal("Temporal", implementation);
    });
    afterAll(() => {
      vi.unstubAllGlobals();
    });
    tests();
  });
}

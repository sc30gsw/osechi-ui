import { expect } from "vite-plus/test";

expect.addEqualityTesters([
  (received: unknown, expected: unknown) =>
    received instanceof Element && expected instanceof Element ? received === expected : undefined,
]);

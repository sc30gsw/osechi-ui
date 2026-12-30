import { expect } from "vite-plus/test";

expect.addEqualityTesters([
  (received: unknown, expected: unknown) =>
    received instanceof Node && expected instanceof Node ? received === expected : undefined,
]);

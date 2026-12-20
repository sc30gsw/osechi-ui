import { expectTypeOf, test } from "vite-plus/test";
import type { RovingStep } from "#/src/roving-step.ts";

test("RovingStep is a handled destination or an unhandled step with no destination", () => {
  expectTypeOf<RovingStep>().toEqualTypeOf<{ handled: false } | { handled: true; to: number }>();
  const unhandled: RovingStep = { handled: false };
  const handled: RovingStep = { handled: true, to: 2 };
  expectTypeOf(unhandled).toMatchTypeOf<RovingStep>();
  expectTypeOf(handled).toMatchTypeOf<RovingStep>();
});

test("an unhandled RovingStep refuses a destination", () => {
  expectTypeOf<Extract<RovingStep, { handled: false }>>().toEqualTypeOf<{ handled: false }>();
  expectTypeOf<Extract<RovingStep, { handled: false }>>().not.toHaveProperty("to");
});

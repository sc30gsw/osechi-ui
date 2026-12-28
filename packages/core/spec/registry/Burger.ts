import { burgerLook } from "#/spec/look/Burger.ts";
import { burgerSpec } from "#/spec/Burger.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const burgerRows = {
  Burger: { function: { written: burgerSpec }, look: { written: burgerLook } },
} as const satisfies RegistryRows;

type Own = typeof burgerRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

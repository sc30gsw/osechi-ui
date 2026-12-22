import { transitionLook } from "#/spec/look/Transition.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { transitionSpec } from "#/spec/Transition.ts";

export const transitionRows = {
  Transition: { function: { written: transitionSpec }, look: { written: transitionLook } },
} as const satisfies RegistryRows;

type Own = typeof transitionRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

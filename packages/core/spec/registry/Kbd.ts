import { kbdSpec } from "#/spec/Kbd.ts";
import { kbdLook } from "#/spec/look/Kbd.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const kbdRows = {
  Kbd: { function: { written: kbdSpec }, look: { written: kbdLook } },
} as const satisfies RegistryRows;

type Own = typeof kbdRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

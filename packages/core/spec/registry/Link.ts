import { linkSpec } from "#/spec/Link.ts";
import { linkLook } from "#/spec/look/Link.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const linkRows = {
  Link: { function: { written: linkSpec }, look: { written: linkLook } },
} as const satisfies RegistryRows;

type Own = typeof linkRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

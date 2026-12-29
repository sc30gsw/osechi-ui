import { navLinkLook } from "#/spec/look/NavLink.ts";
import { navLinkSpec } from "#/spec/NavLink.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const navLinkRows = {
  NavLink: { function: { written: navLinkSpec }, look: { written: navLinkLook } },
} as const satisfies RegistryRows;

type Own = typeof navLinkRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

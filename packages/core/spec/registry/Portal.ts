import { portalSpec } from "#/spec/Portal.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const portalRows = {
  Portal: { function: { written: portalSpec }, look: "draws none" },
  OptionalPortal: { coveredBy: "Portal" },
} as const satisfies RegistryRows;

type Own = typeof portalRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

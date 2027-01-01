import { tiltLook } from "#/spec/look/Tilt.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { tiltSpec } from "#/spec/Tilt.ts";

export const tiltRows = {
  Tilt: { function: { written: tiltSpec }, look: { written: tiltLook } },
  TiltLayer: { coveredBy: "Tilt" },
} as const satisfies RegistryRows;

type Own = typeof tiltRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

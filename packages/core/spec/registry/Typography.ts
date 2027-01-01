import { typographyLook } from "#/spec/look/Typography.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { typographySpec } from "#/spec/Typography.ts";

export const typographyRows = {
  Typography: { function: { written: typographySpec }, look: { written: typographyLook } },
} as const satisfies RegistryRows;

type Own = typeof typographyRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

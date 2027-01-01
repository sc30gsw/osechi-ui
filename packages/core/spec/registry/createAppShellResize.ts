import { createAppShellResizeSpec } from "#/spec/createAppShellResize.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const createAppShellResizeRows = {
  createAppShellResize: { function: { written: createAppShellResizeSpec }, look: "draws none" },
} as const satisfies RegistryRows;

type Own = typeof createAppShellResizeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

import { floatingWindowSpec } from "#/spec/FloatingWindow.ts";
import { floatingWindowLook } from "#/spec/look/FloatingWindow.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const floatingWindowRows = {
  FloatingWindow: {
    function: { written: floatingWindowSpec },
    look: { written: floatingWindowLook },
  },
  FloatingWindowResizeHandle: { coveredBy: "FloatingWindow" },
} as const satisfies RegistryRows;

type Own = typeof floatingWindowRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

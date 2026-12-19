import { buttonLook } from "#/spec/look/Button.ts";
import { buttonSpec } from "#/spec/Button.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const buttonRows = {
  Button: { function: { written: buttonSpec }, look: { written: buttonLook } },
  ButtonGroup: { coveredBy: "Button" },
  ButtonGroupSection: { coveredBy: "Button" },
} as const satisfies RegistryRows;

type Own = typeof buttonRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

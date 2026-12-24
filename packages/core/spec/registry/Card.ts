import { cardSpec } from "#/spec/Card.ts";
import { cardLook } from "#/spec/look/Card.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const cardRows = {
  Card: { function: { written: cardSpec }, look: { written: cardLook } },
  CardSection: { coveredBy: "Card" },
} as const satisfies RegistryRows;

type Own = typeof cardRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

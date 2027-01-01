import { ratingLook } from "#/spec/look/Rating.ts";
import type { RegistryRows } from "#/spec/registry.ts";
import { ratingSpec } from "#/spec/Rating.ts";

export const ratingRows = {
  Rating: { function: { written: ratingSpec }, look: { written: ratingLook } },
} as const satisfies RegistryRows;

type Own = typeof ratingRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

import type { CheckboxSize } from "#/src/checkbox-types.ts";

const namedSizes: ReadonlySet<unknown> = new Set(["xs", "sm", "md", "lg", "xl"]);

export const lengthOfCheckboxSize = (size: CheckboxSize | null | undefined) =>
  namedSizes.has(size) ? undefined : size;

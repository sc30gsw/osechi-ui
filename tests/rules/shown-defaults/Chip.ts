import type * as Library from "#/packages/core/src/index.ts";

export const chipDefaults = {
  Chip: { type: '"checkbox"', variant: '"filled"' },
  ChipGroup: { multiple: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

import type * as Library from "#/packages/core/src/index.ts";

export const segmentedControlDefaults = {
  SegmentedControl: { orientation: '"horizontal"', size: '"sm"', withItemsBorders: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

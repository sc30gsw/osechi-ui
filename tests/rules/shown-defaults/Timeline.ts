import type * as Library from "#/packages/core/src/index.ts";

export const timelineDefaults = {
  Timeline: { active: "-1", align: '"left"' },
  TimelineItem: { lineVariant: '"solid"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

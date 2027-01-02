import type * as Library from "#/packages/core/src/index.ts";

export const scrollerDefaults = {
  Scroller: { draggable: "true", scrollAmount: "200", withControls: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

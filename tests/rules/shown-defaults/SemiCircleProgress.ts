import type * as Library from "#/packages/core/src/index.ts";

export const semiCircleProgressDefaults = {
  SemiCircleProgress: {
    size: "200",
    thickness: "12",
    orientation: '"up"',
    fillDirection: '"left-to-right"',
    labelPosition: '"bottom"',
    withAria: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

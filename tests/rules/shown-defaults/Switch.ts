import type * as Library from "#/packages/core/src/index.ts";

export const switchDefaults = {
  Switch: { labelPosition: '"right"', variant: '"filled"', withThumbIndicator: "false" },
  SwitchGroup: { hiddenInputValuesSeparator: '","', labelElement: '"div"', required: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

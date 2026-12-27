import type * as Library from "#/packages/core/src/index.ts";

export const radioDefaults = {
  Radio: { labelPosition: '"right"', variant: '"filled"', withErrorStyles: "true" },
  RadioCard: { withBorder: "true" },
  RadioGroup: { labelElement: '"div"', required: "false" },
  RadioIndicator: { variant: '"filled"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

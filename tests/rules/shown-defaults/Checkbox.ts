import type * as Library from "#/packages/core/src/index.ts";

export const checkboxDefaults = {
  Checkbox: { labelPosition: '"right"', variant: '"filled"', withErrorStyles: "true" },
  CheckboxCard: { withBorder: "true" },
  CheckboxGroup: { hiddenInputValuesSeparator: '","', labelElement: '"div"', required: "false" },
  CheckboxIndicator: { variant: '"filled"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

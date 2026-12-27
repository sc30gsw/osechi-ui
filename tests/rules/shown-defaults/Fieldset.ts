import type * as Library from "#/packages/core/src/index.ts";

export const fieldsetDefaults = {
  Fieldset: { legendPlacement: '"inside"', variant: '"default"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

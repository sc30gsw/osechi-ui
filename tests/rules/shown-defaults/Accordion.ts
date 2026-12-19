import type * as Library from "#/packages/core/src/index.ts";

export const accordionDefaults = {
  Accordion: {
    chevronIconSize: "16",
    chevronPosition: '"right"',
    disableChevronRotation: "false",
    disableCollapse: "false",
    keepMounted: "true",
    keepMountedMode: '"activity"',
    loop: "true",
    variant: '"default"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

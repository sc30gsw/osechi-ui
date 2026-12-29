import type * as Library from "#/packages/core/src/index.ts";

export const statDefaults = {
  Stat: { animate: "false", loading: "false", size: '"md"', withDiffIcon: "true" },
  StatCountdown: { format: '"HH:mm:ss"' },
  StatDiff: { withIcon: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

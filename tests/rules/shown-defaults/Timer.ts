import type * as Library from "#/packages/core/src/index.ts";

export const timerDefaults = {
  Timer: {
    autoStart: "false",
    countdown: "false",
    format: '"HH:mm:ss"',
    interval: "1000",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

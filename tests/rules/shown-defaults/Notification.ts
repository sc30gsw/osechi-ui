import type * as Library from "#/packages/core/src/index.ts";

export const notificationDefaults = {
  Notification: { actionPosition: '"auto"', variant: '"filled"', withCloseButton: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

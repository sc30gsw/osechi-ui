import type * as Library from "#/packages/core/src/index.ts";

export const notificationDefaults = {
  Notification: { variant: '"filled"', withCloseButton: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

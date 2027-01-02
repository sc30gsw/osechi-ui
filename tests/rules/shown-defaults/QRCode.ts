import type * as Library from "#/packages/core/src/index.ts";

export const qRCodeDefaults = {
  QRCode: { errorCorrectionLevel: '"M"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

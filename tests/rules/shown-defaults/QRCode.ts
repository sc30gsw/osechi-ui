import type * as Library from "#/packages/core/src/index.ts";

export const qrCodeDefaults = {
  QRCode: { errorCorrectionLevel: '"M"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

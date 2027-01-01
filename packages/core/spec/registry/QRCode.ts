import { qrCodeLook } from "#/spec/look/QRCode.ts";
import { qrCodeSpec } from "#/spec/QRCode.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const qRCodeRows = {
  QRCode: { function: { written: qrCodeSpec }, look: { written: qrCodeLook } },
} as const satisfies RegistryRows;

type Own = typeof qRCodeRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

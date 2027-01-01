import { deviceFrameSpec } from "#/spec/DeviceFrame.ts";
import { deviceFrameLook } from "#/spec/look/DeviceFrame.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const deviceFrameRows = {
  DeviceFrame: { function: { written: deviceFrameSpec }, look: { written: deviceFrameLook } },
} as const satisfies RegistryRows;

type Own = typeof deviceFrameRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

import type { DeviceFrameProps } from "@osechi/animated";

export const deviceFrameSectionId = "device-frame-shapes";

export const deviceFrameImageName = "Hills in a device";

export const deviceFrameAddress = "example.com/hills";

export const deviceFrameSetups = {
  Browser: { device: "browser", address: deviceFrameAddress },
  Android: { device: "android" },
  Landscape: { orientation: "landscape" },
  "Wide camera": { camera: "pill" },
  "Dark frame": { colorScheme: "dark" },
} satisfies Record<string, DeviceFrameProps>;

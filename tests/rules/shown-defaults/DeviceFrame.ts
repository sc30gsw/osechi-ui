import type { LibraryExports } from "#/scripts/library-exports.ts";

export const deviceFrameDefaults = {
  DeviceFrame: { camera: '"dot"', device: '"phone"', orientation: '"portrait"' },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };

import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";

const { DeviceFrame } = library;

const reads = {
  DeviceFrame: [
    ["address", theToken, byTestId("DeviceFrameAddress")],
    ["screen", theApps, byTestId("DeviceFrameScreen")],
  ],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const deviceFrameFontFamily: FontFamilySection = {
  markup: () => (
    <DeviceFrame
      device="browser"
      address="example.com"
      attributes={{
        address: { "data-testid": "DeviceFrameAddress" },
        screen: { "data-testid": "DeviceFrameScreen" },
      }}
    >
      Content
    </DeviceFrame>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

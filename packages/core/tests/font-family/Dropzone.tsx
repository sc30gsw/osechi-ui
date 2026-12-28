import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Dropzone, DropzoneFullScreen } = library;

const reads = {
  Dropzone: [
    ["root", theApps, byTestId("Dropzone")],
    ["inner", theApps, inside("Dropzone", ".osechi-Dropzone-inner")],
  ],
  DropzoneFullScreen: [["root", theApps, byTestId("DropzoneFullScreen")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const dropzoneFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Dropzone data-testid="Dropzone" onDrop={() => undefined}>
        Drop files here
      </Dropzone>
      <DropzoneFullScreen
        data-testid="DropzoneFullScreen"
        withinPortal={false}
        onDrop={() => undefined}
      >
        Drop files here
      </DropzoneFullScreen>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

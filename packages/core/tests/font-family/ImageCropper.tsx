import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ImageCropper } = library;

const reads = {
  ImageCropper: [["root", theApps, byTestId("ImageCropper")]],
  ImageCropperControls: [["root", theApps, byTestId("ImageCropper.Controls")]],
  ImageCropperImage: [["root", theApps, byTestId("ImageCropper.Image")]],
  ImageCropperViewport: [["root", theApps, byTestId("ImageCropper.Viewport")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const imageCropperFontFamily: FontFamilySection = {
  markup: () => (
    <ImageCropper data-testid="ImageCropper">
      <ImageCropper.Viewport data-testid="ImageCropper.Viewport">
        <ImageCropper.Image data-testid="ImageCropper.Image" />
      </ImageCropper.Viewport>
      <ImageCropper.Controls data-testid="ImageCropper.Controls" />
    </ImageCropper>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

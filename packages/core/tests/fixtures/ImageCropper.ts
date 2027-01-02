import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const imageCropperFixtures = {
  ImageCropper: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { withControls: true, withGrid: true, resizable: true, children: "Content" },
    drawings: [{ children: undefined }],
  },
  ImageCropperControls: {
    outOfAnAgentsReach: "a slider",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined },
    drawings: [{}],
    drawnBy: { zoomSlider: "Slider" },
    within: "ImageCropper",
  },
  ImageCropperImage: {
    tag: "img",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {},
    within: "ImageCropper",
    keptStyle: {
      visibility: "hidden",
      transform: "translate(0px, 0px) rotate(0deg) scale(1, 1)",
    },
  },
  ImageCropperViewport: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    within: "ImageCropper",
    keptPartStyles: { overlay: { display: "none" } },
    behaviourWrites: {
      gridLine: ["--image-cropper-place"],
      resizeHandle: ["--image-cropper-place", "--image-cropper-cursor", "--image-cropper-mark"],
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof imageCropperFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

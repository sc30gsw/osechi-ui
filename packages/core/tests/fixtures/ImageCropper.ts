import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const imageCropperFixtures = {
  ImageCropper: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { withControls: true, withGrid: true, resizable: true },
  },
  ImageCropperControls: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: {},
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
  },
  ImageCropperViewport: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    within: "ImageCropper",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof imageCropperFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

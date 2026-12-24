import type { LibraryExports } from "#/packages/core/spec/library.ts";

export const carouselDefaults = {
  Carousel: {
    autoplay: "false",
    includeGapInSize: "true",
    initialSlide: "0",
    orientation: '"horizontal"',
    slideGap: "0",
    slideSize: '"100%"',
    type: '"media"',
    withControls: "true",
    withIndicators: "false",
    withKeyboardEvents: "true",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: Readonly<Record<string, string>> };

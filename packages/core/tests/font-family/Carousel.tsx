import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Carousel } = library;

const reads = {
  Carousel: [["root", theApps, byTestId("Carousel")]],
  CarouselSlide: [["root", theApps, byTestId("Carousel.Slide")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const carouselFontFamily: FontFamilySection = {
  markup: () => (
    <Carousel data-testid="Carousel" aria-label="Photos">
      <Carousel.Slide data-testid="Carousel.Slide">Slide</Carousel.Slide>
    </Carousel>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}

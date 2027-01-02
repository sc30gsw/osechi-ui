import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const carouselFixtures = {
  Carousel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    containerInsideRoot: true,
    partsMissingFromServerMarkup: ["indicator"],
    drawnBy: {
      control: "UnstyledButton",
      indicator: "UnstyledButton",
      playControl: "UnstyledButton",
    },
    behaviourWrites: { indicators: ["--carousel-indicator-count"] },
    keptPartStyles: {
      container: { display: "var(--carousel-display,flex)" },
      viewport: {
        "overflow-x": "auto",
        "overflow-y": "hidden",
        "overscroll-behavior-x": "contain",
        position: "relative",
        "scroll-snap-type": "x mandatory",
      },
    },
    elementProps: { children: true, nextControlIcon: true, previousControlIcon: true },
    props: {
      children: "Content",
      autoplay: true,
      controlSize: 40,
      withIndicators: true,
      nextControlIcon: "after",
      previousControlIcon: "before",
      slideGap: { base: "xs", md: "xl" },
    },
  },
  CarouselSlide: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptStyle: {
      "flex-shrink": "0",
      "scroll-snap-align": "center",
      "scroll-snap-stop": "always",
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof carouselFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

import { createComponent, type JSX } from "@solidjs/web";
import type { LibraryExports } from "#/spec/library.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";
import type * as Library from "../../../carousel/src/index.ts";

const { CarouselSlide } = (await import("../../../carousel/dist/index.js")) as typeof Library;

const oneSlide = (() =>
  createComponent(CarouselSlide, { children: "Content" })) as unknown as JSX.Element;

export const carouselFixtures = {
  Carousel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, nextControlIcon: true, previousControlIcon: true },
    props: { children: oneSlide, height: 200, slideGap: { base: "xs", md: "xl" } },
  },
  CarouselSlide: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    within: "Carousel",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof carouselFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}

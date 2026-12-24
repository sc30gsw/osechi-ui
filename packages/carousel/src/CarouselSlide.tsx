import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import * as stylex from "@stylexjs/stylex";
import { createUniqueId } from "solid-js";
import { useCarousel } from "#/src/internal-carousel-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    CarouselSlide: CarouselSlideProps;
  }
}

const vertical = '[data-orientation="vertical"]';
const slideSize = "var(--carousel-slide-size, 100%)";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    flexShrink: 0,
    height: { default: null, [vertical]: slideSize },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    position: "relative",
    width: { default: slideSize, [vertical]: null },
  },
});

export type CarouselSlideProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<CarouselSlideProps>("CarouselSlide")({});

export function CarouselSlide(rawProps: CarouselSlideProps) {
  const props = withDefaults(defaults, rawProps);
  const carousel = useCarousel();
  const id = createUniqueId();
  const { root } = carousel.behaviour.bind(
    createParts("CarouselSlide", styles, props, {
      keep: ["children"],
      mod: () => ({ orientation: carousel.orientation() }),
      fallback: { "aria-label": () => "Carousel slide" },
      carried: carousel.carried({ root: "slide" }),
    }),
    { root: { slot: "item", props: () => ({ id }) } },
  );
  return <div {...root}>{props.children}</div>;
}

CarouselSlide.classes = { root: stableClass("CarouselSlide", "root") };
CarouselSlide.extend = extend<CarouselSlideProps>;
CarouselSlide.withProps = withProps(CarouselSlide);

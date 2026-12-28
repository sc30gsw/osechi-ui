import { defineVariables } from "@osechi/core/authoring";

export const carouselVariables = defineVariables("Carousel", {
  "carousel-control-size": { kind: "length", responsive: false },
  "carousel-controls-offset": { kind: "length", scale: "spacing", responsive: false },
  "carousel-height": { kind: "length", responsive: false },
  "carousel-slide-gap": { kind: "length", scale: "spacing", responsive: true },
  "carousel-slide-size": { kind: "length", responsive: true },
});

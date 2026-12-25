import { carouselSpec } from "#/spec/Carousel.ts";
import { carouselLook } from "#/spec/look/Carousel.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const carouselRows = {
  Carousel: { function: { written: carouselSpec }, look: { written: carouselLook } },
  CarouselSlide: { coveredBy: "Carousel" },
} as const satisfies RegistryRows;

type Own = typeof carouselRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

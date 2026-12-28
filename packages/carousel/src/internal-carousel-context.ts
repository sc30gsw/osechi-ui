import {
  type Behaviour,
  type Carrier,
  type carousel,
  requiredContext,
} from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";

type CarouselContextValue = {
  readonly behaviour: Behaviour<typeof carousel>;
  readonly orientation: () => CarouselOrientation;
  readonly carried: Carrier<"slide">;
};

export const CarouselContext = createContext<CarouselContextValue | null>(null);

export function useCarousel(part: string): CarouselContextValue {
  return requiredContext(CarouselContext, "Carousel")(part);
}

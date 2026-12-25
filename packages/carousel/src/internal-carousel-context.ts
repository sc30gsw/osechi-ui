import type { Behaviour, Carrier, carousel } from "@osechi/core/authoring";
import { createContext, useContext } from "solid-js";
import type { CarouselOrientation } from "#/src/internal-carousel-states.ts";

type CarouselContextValue = {
  readonly behaviour: Behaviour<typeof carousel>;
  readonly orientation: () => CarouselOrientation;
  readonly carried: Carrier<"slide">;
};

export const CarouselContext = createContext<CarouselContextValue | null>(null);

export function useCarousel(): CarouselContextValue {
  const context = useContext(CarouselContext);
  if (context === null) throw new Error("Carousel.Slide must be rendered inside Carousel.");
  return context;
}

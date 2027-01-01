/** What a pointer does with the handle: nothing, a press that has not moved, a slide, or the time after a slide whose click still counts for nothing. */
export type Slide = "resting" | "pressed" | "sliding" | "slid";

export type SlideEvent =
  | { readonly kind: "down" }
  | { readonly kind: "downBesideTheHandle" }
  | { readonly kind: "move"; readonly distance: number }
  | { readonly kind: "up"; readonly isAtTheEnd: boolean }
  | { readonly kind: "lost" }
  | { readonly kind: "click" };

export type SlideStep = {
  readonly slide: Slide;
  /** What the event asks for: to run the action, to take a short press, or nothing. */
  readonly asks: "confirm" | "press" | undefined;
};

/** How far a press may wander and still be a press, in pixels. */
export const pressSlop = 4;

export function slideAfter(slide: Slide, event: SlideEvent): SlideStep {
  const isHeld = slide === "pressed" || slide === "sliding";
  switch (event.kind) {
    case "down":
      return { slide: "pressed", asks: undefined };
    case "downBesideTheHandle":
      return { slide: isHeld ? slide : "resting", asks: undefined };
    case "move":
      return {
        slide: slide === "pressed" && event.distance >= pressSlop ? "sliding" : slide,
        asks: undefined,
      };
    case "up":
      if (!isHeld) return { slide, asks: undefined };
      if (slide === "pressed") return { slide: "resting", asks: undefined };
      return { slide: "slid", asks: event.isAtTheEnd ? "confirm" : undefined };
    case "lost":
      return { slide: isHeld ? "slid" : slide, asks: undefined };
    case "click":
      return { slide: isHeld ? slide : "resting", asks: slide === "resting" ? "press" : undefined };
  }
}

/** How far along its way a handle is, from 0 to 1. */
export function progressOf(distance: number, way: number): number {
  return way <= 0 ? 0 : Math.min(1, Math.max(0, distance / way));
}

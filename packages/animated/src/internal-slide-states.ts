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

function isHeld(slide: Slide): boolean {
  return slide === "pressed" || slide === "sliding";
}

function afterMove(slide: Slide, distance: number): Slide {
  return slide === "pressed" && distance >= pressSlop ? "sliding" : slide;
}

function afterUp(slide: Slide, isAtTheEnd: boolean): SlideStep {
  if (slide === "sliding") return { slide: "slid", asks: isAtTheEnd ? "confirm" : undefined };
  return { slide: slide === "pressed" ? "resting" : slide, asks: undefined };
}

export function slideAfter(slide: Slide, event: SlideEvent): SlideStep {
  const unlessHeld = isHeld(slide) ? slide : "resting";
  switch (event.kind) {
    case "down":
      return { slide: "pressed", asks: undefined };
    case "downBesideTheHandle":
      return { slide: unlessHeld, asks: undefined };
    case "move":
      return { slide: afterMove(slide, event.distance), asks: undefined };
    case "up":
      return afterUp(slide, event.isAtTheEnd);
    case "lost":
      return { slide: isHeld(slide) ? "slid" : slide, asks: undefined };
    case "click":
      return { slide: unlessHeld, asks: slide === "resting" ? "press" : undefined };
  }
}

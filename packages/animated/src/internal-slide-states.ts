export type Slide = "resting" | "pressed" | "sliding" | "ignoresAPointerClick";

export type SlideEvent =
  | { readonly kind: "down" }
  | { readonly kind: "downBesideTheHandle" }
  | { readonly kind: "move"; readonly distance: number }
  | { readonly kind: "up"; readonly isAtTheEnd: boolean }
  | { readonly kind: "lost" }
  | { readonly kind: "click"; readonly isFromAPointer: boolean };

export type SlideStep = {
  readonly slide: Slide;
  readonly asks: "confirm" | "press" | undefined;
};

export const pressSlopInPixels = 4;

function isHeld(slide: Slide): boolean {
  return slide === "pressed" || slide === "sliding";
}

function afterMove(slide: Slide, distance: number): Slide {
  return slide === "pressed" && distance >= pressSlopInPixels ? "sliding" : slide;
}

function afterUp(slide: Slide, isAtTheEnd: boolean): SlideStep {
  if (slide === "sliding") {
    return { slide: "ignoresAPointerClick", asks: isAtTheEnd ? "confirm" : undefined };
  }
  return { slide: slide === "pressed" ? "resting" : slide, asks: undefined };
}

function afterClick(slide: Slide, isFromAPointer: boolean): SlideStep {
  if (isHeld(slide)) return { slide, asks: undefined };
  if (slide === "ignoresAPointerClick" && isFromAPointer)
    return { slide: "resting", asks: undefined };
  return { slide, asks: "press" };
}

export function slideAfter(slide: Slide, event: SlideEvent): SlideStep {
  switch (event.kind) {
    case "down":
      return { slide: "pressed", asks: undefined };
    case "downBesideTheHandle":
      return { slide: isHeld(slide) ? slide : "resting", asks: undefined };
    case "move":
      return { slide: afterMove(slide, event.distance), asks: undefined };
    case "up":
      return afterUp(slide, event.isAtTheEnd);
    case "lost":
      return { slide: isHeld(slide) ? "ignoresAPointerClick" : slide, asks: undefined };
    case "click":
      return afterClick(slide, event.isFromAPointer);
  }
}

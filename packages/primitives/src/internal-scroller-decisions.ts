export type Drag = "none" | "near" | "far";

export type ScrollerDrag = { readonly drag: Drag; readonly swallowing: boolean };

export type DragSignal = "pressed" | "movedFar" | "released" | "dropped" | "expired";

export function dragAfter({ drag, swallowing }: ScrollerDrag, signal: DragSignal): ScrollerDrag {
  switch (signal) {
    case "pressed":
      return { drag: "near", swallowing };
    case "movedFar":
      return { drag: drag === "none" ? "none" : "far", swallowing };
    case "released":
      return { drag: "none", swallowing: swallowing || drag === "far" };
    case "dropped":
      return { drag: "none", swallowing };
    case "expired":
      return { drag, swallowing: false };
  }
}

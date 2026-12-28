export type Drag = "none" | "near" | "far";

export type ScrollerDrag = { readonly drag: Drag; readonly swallowing: boolean };

export type DragSignal = "pressed" | "movedFar" | "released" | "dropped" | "expired";

export function dragAfter(state: ScrollerDrag, signal: DragSignal): ScrollerDrag {
  switch (signal) {
    case "pressed":
      return { drag: "near", swallowing: state.swallowing };
    case "movedFar":
      return state.drag === "none" ? state : { drag: "far", swallowing: state.swallowing };
    case "released":
      return { drag: "none", swallowing: state.swallowing || state.drag === "far" };
    case "dropped":
      return { drag: "none", swallowing: state.swallowing };
    case "expired":
      return { drag: state.drag, swallowing: false };
  }
}

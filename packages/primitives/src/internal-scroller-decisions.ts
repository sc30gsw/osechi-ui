export type DragState = {
  readonly dragging: boolean;
  readonly moved: boolean;
  readonly swallowing: boolean;
};

export type DragSignal = "pressed" | "refused" | "movedFar" | "released" | "left" | "clicked";

export function dragAfter(state: DragState, signal: DragSignal): DragState {
  switch (signal) {
    case "pressed":
      return { dragging: true, moved: false, swallowing: false };
    case "refused":
    case "clicked":
      return { dragging: state.dragging, moved: state.moved, swallowing: false };
    case "movedFar":
      return { dragging: state.dragging, moved: state.dragging, swallowing: state.swallowing };
    case "left":
      return state.dragging ? dragAfter(state, "released") : state;
    case "released":
      return { dragging: false, moved: false, swallowing: state.swallowing || state.moved };
  }
}

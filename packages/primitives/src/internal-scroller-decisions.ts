export type DragState = {
  readonly dragging: boolean;
  readonly moved: boolean;
  readonly swallowing: boolean;
};

export type DragSignal =
  | "pressed"
  | "refused"
  | "movedFar"
  | "released"
  | "left"
  | "clicked"
  | "expired";

export function dragAfter(state: DragState, signal: DragSignal): DragState {
  switch (signal) {
    case "pressed":
      return { dragging: true, moved: false, swallowing: false };
    case "refused":
      return { dragging: state.dragging, moved: state.dragging && state.moved, swallowing: false };
    case "clicked":
    case "expired":
      return { dragging: state.dragging, moved: state.moved, swallowing: false };
    case "movedFar":
      return {
        dragging: state.dragging,
        moved: state.moved || state.dragging,
        swallowing: state.swallowing,
      };
    case "left":
      return { dragging: false, moved: state.moved, swallowing: state.swallowing };
    case "released":
      return { dragging: false, moved: false, swallowing: state.swallowing || state.moved };
  }
}

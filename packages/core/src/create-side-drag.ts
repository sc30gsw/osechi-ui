import { createDrag } from "@osechi/primitives";
import type { Accessor } from "solid-js";

/** What a pointer that drags sideways has done so far. */
export type SideDragStep = {
  readonly isFirst: boolean;
  readonly isLast: boolean;
  /** Whether the browser took the pointer away. It is the last step then. */
  readonly isCanceled: boolean;
  /** How far the pointer is to the right of where it went down, in pixels. */
  readonly right: number;
  /** Whether the pointer moved sideways since the step before. */
  readonly hasMoved: boolean;
};

export function createSideDrag(onStep: (step: SideDragStep) => void): {
  readonly ref: (element: HTMLElement) => void;
  readonly isActive: Accessor<boolean>;
} {
  const { ref, active } = createDrag<HTMLElement>(({ first, last, canceled, movement, delta }) =>
    onStep({
      isFirst: first,
      isLast: last,
      isCanceled: canceled,
      right: movement[0],
      hasMoved: delta[0] !== 0,
    }),
  );
  return { ref: (element) => ref(element), isActive: active };
}

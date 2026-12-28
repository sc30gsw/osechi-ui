import { createFocusWithin } from "@osechi/primitives";

export function createFocusLeave(onLeave: () => void): (element: Element) => void {
  const { ref } = createFocusWithin({ onBlur: () => onLeave() });
  return (element) => ref(element);
}

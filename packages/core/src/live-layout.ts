import { createClickOutside, createElementSize, createViewportSize } from "@osechi/primitives";
import type { Accessor } from "solid-js";

type BorderBox = {
  readonly ref: (element: Element) => void;
  readonly width: Accessor<number>;
  readonly height: Accessor<number>;
};

export function createBorderBox(): BorderBox {
  const { ref, width, height } = createElementSize({ box: "border-box" });
  return { ref: (element) => ref(element), width: () => width(), height: () => height() };
}

export function createScreenWidth(): Accessor<number> {
  const { width } = createViewportSize();
  return () => width();
}

export function createPressOutside(
  onPress: () => void,
  enabled: Accessor<boolean>,
): (element: Element) => void {
  const ref = createClickOutside(() => onPress(), undefined, undefined, enabled);
  return (element) => ref(element);
}

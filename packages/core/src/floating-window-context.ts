import { createContext } from "solid-js";
import type { FloatingWindowDimensions, FloatingWindowSize } from "#/src/floating-window-size.ts";
import { requiredContext } from "#/src/parent-context.ts";

export const resizeHandleSelector = "[data-floating-window-resize-handle]";

type FloatingWindowContextValue = {
  readonly dimensions: () => FloatingWindowDimensions | undefined;
  readonly shownSize: () => FloatingWindowSize;
  readonly measure: () => FloatingWindowSize;
  readonly resizeTo: (asked: Partial<FloatingWindowSize>) => void;
  readonly tellResizeStart: () => void;
  readonly tellResizeEnd: () => void;
};

export const FloatingWindowContext = createContext<FloatingWindowContextValue | null>(null);

export const useFloatingWindow = requiredContext(FloatingWindowContext, "FloatingWindow");

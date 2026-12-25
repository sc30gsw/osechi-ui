import type { CarriedStyling } from "@osechi/core/authoring";
import { createContext, useContext } from "solid-js";
import type { DragShown } from "#/src/internal-dropzone-states.ts";

export const DropzoneContext = createContext<(() => DragShown) | null>(null);

export function useShownDrag(part: string): () => DragShown {
  const shown = useContext(DropzoneContext);
  if (shown === null) throw new Error(`${part} must be rendered inside Dropzone.`);
  return shown;
}

export const DropzoneCarrier = createContext<CarriedStyling | null>(null);

import type { CarriedStyling } from "@osechi/core/authoring";
import { createContext, useContext } from "solid-js";
import type { DragShown } from "#/src/internal-dropzone-states.ts";

export type DropzoneShown = DragShown | "uploading";

export const DropzoneContext = createContext<(() => DropzoneShown) | null>(null);

export function useShown(part: string): () => DropzoneShown {
  const shown = useContext(DropzoneContext);
  if (shown === null) throw new Error(`${part} must be rendered inside Dropzone.`);
  return shown;
}

export const DropzoneCarrier = createContext<CarriedStyling | null>(null);

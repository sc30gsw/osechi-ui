import { type CarriedStyling, requiredContext } from "@osechi/core/authoring";
import { createContext } from "solid-js";
import type { DragShown } from "#/src/internal-dropzone-states.ts";

export type DropzoneShown = DragShown | "uploading";

export const DropzoneContext = createContext<(() => DropzoneShown) | null>(null);

export function useShown(part: string): () => DropzoneShown {
  return requiredContext(DropzoneContext, "Dropzone")(part);
}

export const DropzoneCarrier = createContext<CarriedStyling | null>(null);

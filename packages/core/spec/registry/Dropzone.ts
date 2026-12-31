import { dropzoneSpec } from "#/spec/Dropzone.ts";
import { dropzoneLook } from "#/spec/look/Dropzone.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const dropzoneRows = {
  Dropzone: { function: { written: dropzoneSpec }, look: { written: dropzoneLook } },
  DropzoneAccept: { coveredBy: "Dropzone" },
  DropzoneFullScreen: { coveredBy: "Dropzone" },
  DropzoneIdle: { coveredBy: "Dropzone" },
  DropzoneReject: { coveredBy: "Dropzone" },
  DropzoneUploading: { coveredBy: "Dropzone" },
} as const satisfies RegistryRows;

type Own = typeof dropzoneRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

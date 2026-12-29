import { editableLook } from "#/spec/look/Editable.ts";
import { editableSpec } from "#/spec/Editable.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const editableRows = {
  Editable: { function: { written: editableSpec }, look: { written: editableLook } },
  EditableArea: { coveredBy: "Editable" },
  EditableCancelTrigger: { coveredBy: "Editable" },
  EditableControl: { coveredBy: "Editable" },
  EditableEditTrigger: { coveredBy: "Editable" },
  EditableInput: { coveredBy: "Editable" },
  EditablePreview: { coveredBy: "Editable" },
  EditableSubmitTrigger: { coveredBy: "Editable" },
  EditableTextarea: { coveredBy: "Editable" },
} as const satisfies RegistryRows;

type Own = typeof editableRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

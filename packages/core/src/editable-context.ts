import { createContext, useContext } from "solid-js";
import type { ComponentProps } from "@solidjs/web";
import type { Carrier } from "#/src/carried-styling.ts";
import type { EditableController } from "#/src/create-editable.ts";
import type { EditableFocus } from "#/src/create-editable-focus.ts";

export type EditablePart =
  | "area"
  | "preview"
  | "input"
  | "control"
  | "editTrigger"
  | "submitTrigger"
  | "cancelTrigger";

/** @public */
export type EditablePlaceholder = {
  /** Shown in the field while its text is empty. */
  edit?: string;
  /** Shown in the preview while the text is empty. */
  preview?: string;
};

type EditableNames = Pick<
  ComponentProps<"div">,
  "aria-label" | "aria-labelledby" | "aria-describedby"
>;

export type EditableField = {
  readonly names: EditableNames;
  readonly placeholder: EditablePlaceholder;
  readonly multiline: boolean;
  readonly autosize: boolean;
  readonly minRows: number | undefined;
  readonly maxRows: number | undefined;
  readonly maxLength: number | undefined;
  readonly required: boolean | undefined;
  readonly name: string | undefined;
};

type EditableContextValue = {
  readonly controller: () => EditableController;
  readonly focus: EditableFocus;
  readonly field: EditableField;
  readonly carried: Carrier<EditablePart>;
};

export const EditableContext = createContext<EditableContextValue | null>(null);

export function useEditable(part: string): EditableContextValue {
  const context = useContext(EditableContext);
  if (context === null) throw new Error(`${part} must be rendered inside Editable.`);
  return context;
}

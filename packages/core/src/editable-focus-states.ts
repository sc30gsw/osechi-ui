/** @public */
export type EditableActivationMode = "focus" | "click" | "dblclick" | "none";

/** @public */
export type EditableSubmitMode = "both" | "enter" | "blur" | "none";

type Preview = { readonly activationMode: EditableActivationMode; readonly locked: boolean };

export type PreviewPress = "focus" | "click" | "dblclick" | "key";

export type FocusTarget = "final" | "preview" | "first";

export const takesPresses = ({ activationMode, locked }: Preview): boolean =>
  activationMode !== "none" && !locked;

export function startsEdit(press: PreviewPress, preview: Preview): boolean {
  const { activationMode } = preview;
  if (!takesPresses(preview)) return false;
  if (press === "key") return true;
  return press === activationMode || (press === "click" && activationMode === "focus");
}

export const submitsOn = (how: "enter" | "blur", mode: EditableSubmitMode): boolean =>
  mode === "both" || mode === how;

export function focusAfterExit(hasFinal: boolean, preview: Preview): FocusTarget {
  if (hasFinal) return "final";
  return takesPresses(preview) ? "preview" : "first";
}

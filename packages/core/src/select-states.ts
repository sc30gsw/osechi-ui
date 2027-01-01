export type SelectText = {
  readonly typed: string | undefined;
  readonly value: unknown;
  readonly label: string | undefined;
};

export type ChosenOption = Pick<SelectText, "value" | "label">;

export type SelectEdit = "typed" | "filled" | "written";

export function textOnceChosen(
  before: SelectText,
  chosen: ChosenOption,
  keepsTyped = false,
): SelectText {
  const { value, label } = before;
  if (value === chosen.value && label === chosen.label) return before;
  const isStillAbout = value === chosen.value && (label === undefined || keepsTyped);
  return {
    typed: isStillAbout ? before.typed : undefined,
    value: chosen.value,
    label: chosen.label,
  };
}

export function shownText({ typed, label }: SelectText): string {
  return typed ?? label ?? "";
}

export function textToTell(text: SelectText, shown: string): string | undefined {
  if (text.typed !== undefined) return undefined;
  const wanted = shownText(text);
  return wanted === shown ? undefined : wanted;
}

export function valueOnceSubmitted<Value>(
  held: Value | null,
  submitted: Value,
  allowsDeselect: boolean,
): Value | null {
  return allowsDeselect && held === submitted ? null : submitted;
}

export function answerToEdit(
  edit: SelectEdit,
  {
    searchable,
    readOnly,
    named,
  }: {
    readonly searchable: boolean;
    readonly readOnly: boolean;
    readonly named: boolean;
  },
): "choose" | "search" | "refuse" {
  if (readOnly) return "refuse";
  if (edit !== "typed" && named) return "choose";
  return searchable && edit !== "written" ? "search" : "refuse";
}

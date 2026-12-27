export type HeldText = string | number | readonly string[];

export type Hearing = "input" | "change" | "compositionend";

export type TextLook = "now" | "later" | "none";

type FieldNow = {
  readonly composing: boolean;
  readonly looksAfterEdits: boolean;
  readonly unfinished: boolean;
};

export function lookAfter(
  heard: Hearing,
  { composing, looksAfterEdits, unfinished }: FieldNow,
): TextLook {
  if (composing) return "none";
  if (heard === "change") return "later";
  if (!looksAfterEdits || unfinished) return "none";
  return heard === "compositionend" ? "later" : "now";
}

export function textToShow(held: HeldText | undefined, shown: string, isNumber = false): string {
  if (held === undefined) return shown;
  const text = String(held);
  const sameNumber = isNumber && shown !== "" && text !== "" && Number(shown) === Number(text);
  return sameNumber ? shown : text;
}

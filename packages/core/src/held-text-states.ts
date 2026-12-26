export type HeldText = string | number | readonly string[];

type Hearing = "input" | "change" | "compositionend";

export type TextLook = "now" | "later" | "none";

export function lookAfter(
  heard: Hearing,
  { composing, waitsForChange }: { composing: boolean; waitsForChange: boolean },
): TextLook {
  if (composing || (waitsForChange && heard !== "change")) return "none";
  return heard === "compositionend" ? "later" : "now";
}

export function textToShow(held: HeldText | undefined, shown: string, isNumber = false): string {
  if (held === undefined) return shown;
  const text = String(held);
  const sameNumber = isNumber && shown !== "" && text !== "" && Number(shown) === Number(text);
  return sameNumber ? shown : text;
}

export function caretIn(text: string, typed: string, caret: number): number {
  return Math.max(0, text.length - (typed.length - caret));
}

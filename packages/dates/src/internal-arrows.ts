import { type Turn, type YearJump } from "#/src/internal-pages.ts";
import { type DateStringValue } from "#/src/types.ts";

export type Direction = "up" | "down" | "left" | "right";

export type Placed = { readonly date: DateStringValue; readonly column: number };

export type FocusMove = Placed & {
  readonly turn?: { readonly to: Turn; readonly showing: DateStringValue };
};

export function directionOf(key: string, isRtl: boolean): Direction | undefined {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return isRtl ? "right" : "left";
    case "ArrowRight":
      return isRtl ? "left" : "right";
    default:
      return undefined;
  }
}

const typedInto = "input, select, textarea";

const isHtmlElement = (target: EventTarget | undefined): target is HTMLElement =>
  target !== undefined && "isContentEditable" in target;

export function isTypedInto(event: Event): boolean {
  const [target] = event.composedPath();
  return isHtmlElement(target) && (target.isContentEditable || target.matches(typedInto));
}

export const isHeld = (event: KeyboardEvent) => event.ctrlKey || event.metaKey;

export function jumpOf(event: KeyboardEvent): YearJump | undefined {
  if (!isHeld(event) || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return undefined;
  return {
    kind: "jump",
    to: event.key === "ArrowUp" ? "previous" : "next",
    period: event.shiftKey ? "decade" : "year",
  };
}

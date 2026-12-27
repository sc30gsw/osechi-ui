import { type Turn } from "#/src/internal-pages.ts";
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

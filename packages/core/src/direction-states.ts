type Direction = "ltr" | "rtl";

export function directionRead(held: Direction, given: string | null): Direction {
  return given === "ltr" || given === "rtl" ? given : held;
}

export function otherDirection(held: Direction): Direction {
  return held === "ltr" ? "rtl" : "ltr";
}

export function writesThePage(given: string | null, next: Direction): boolean {
  return given !== next;
}

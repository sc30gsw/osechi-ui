export type FocusWithinSignal =
  | "entered"
  | "leftForAnElement"
  | "leftForNothing"
  | "foundInside"
  | "foundOutside";

export function insideAfter(inside: boolean, signal: FocusWithinSignal): boolean {
  if (signal === "entered") return true;
  if (signal === "leftForAnElement" || signal === "foundOutside") return false;
  return inside;
}

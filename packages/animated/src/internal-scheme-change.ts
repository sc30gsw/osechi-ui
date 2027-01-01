export type SchemeChange = { readonly waiting: number; readonly growing: boolean };
export type SchemeChangeEvent = "press" | "capture" | "end";
export type PressPlace = "button" | "cover";

export const noSchemeChange = { waiting: 0, growing: false } as const satisfies SchemeChange;

export function schemeChangeAfter(change: SchemeChange, event: SchemeChangeEvent): SchemeChange {
  if (event === "press") return { waiting: change.waiting + 1, growing: false };
  if (event === "capture") {
    return { waiting: change.waiting - 1, growing: change.waiting === 1 };
  }
  return { waiting: change.waiting, growing: false };
}

export function handsPressOn(change: SchemeChange, place: PressPlace): boolean {
  return place === "cover" && (change.growing || change.waiting > 0);
}

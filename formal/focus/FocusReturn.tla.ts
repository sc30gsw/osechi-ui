import {
  type FocusAtClose,
  returnsFocus,
} from "#/packages/primitives/src/internal-focus-decisions.ts";

type Place = "nothing" | "body" | "insideTheSurface" | "elsewhere";

let focus!: Place;
let surfaceGiven!: boolean;
let shouldReturnFocus!: boolean;
let closed = false;
let returned = false;

const focusAtClose = (): FocusAtClose => {
  if (focus !== "insideTheSurface") return focus;
  return surfaceGiven ? "inside" : "elsewhere";
};

export const close = () => {
  if (closed) return;
  returned = returnsFocus(focusAtClose(), () => shouldReturnFocus);
  closed = true;
};

const isUnmoved = () =>
  focus === "nothing" || focus === "body" || (focus === "insideTheSurface" && surfaceGiven);

export const focusTheUserMovedElsewhereStays = () => focus !== "elsewhere" || !returned;

export const focusInsideANamelessSurfaceStays = () =>
  focus !== "insideTheSurface" || surfaceGiven || !returned;

export const shouldReturnFocusOffReturnsNothing = () => shouldReturnFocus || !returned;

export const aCloseReturnsFocusFromTheBodyNothingOrTheSurface = () =>
  !closed || !shouldReturnFocus || !isUnmoved() || returned;

export const onlyACloseReturnsFocus = () => !returned || closed;

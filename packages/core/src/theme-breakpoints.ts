import { isRecord } from "#/src/box-mod.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { isSizeName } from "#/src/css-syntax.ts";
import { isQueryWidth, ownWidthOf, pixelsOf } from "#/src/query-width.ts";
import {
  baseKey,
  type BreakpointSet,
  breakpointWidths,
  libraryBreakpoints,
} from "#/src/style-prop-table.ts";

const idOffset = 2_166_136_261;
const idPrime = 16_777_619;

function idOf(widths: BreakpointSet["widths"]): string {
  const written = widths.map((pair) => pair.join(":")).join(";");
  const hash = Array.from(written).reduce(
    (before, character) => Math.imul(before ^ (character.codePointAt(0) ?? 0), idPrime),
    idOffset,
  );
  return `b${(hash >>> 0).toString(36)}`;
}

function isWritableBreakpoint(entry: [string, unknown]): entry is [string, string] {
  const [name, width] = entry;
  return (
    isSizeName(name) &&
    name !== baseKey &&
    ownWidthOf(name) === undefined &&
    typeof width === "string" &&
    isQueryWidth(width)
  );
}

export function writableBreakpointsOf(theme: OsechiTheme): Pick<OsechiTheme, "breakpoints"> {
  const given: unknown = theme.breakpoints;
  return isRecord(given)
    ? { breakpoints: Object.fromEntries(Object.entries(given).filter(isWritableBreakpoint)) }
    : {};
}

const setsByTheme = new WeakMap<OsechiTheme, BreakpointSet>();

function setOf(theme: OsechiTheme): BreakpointSet {
  const own = Object.entries(writableBreakpointsOf(theme).breakpoints ?? {});
  const widths = Object.entries({ ...breakpointWidths, ...Object.fromEntries(own) }).toSorted(
    ([, narrower], [, wider]) => pixelsOf(narrower) - pixelsOf(wider),
  );
  const id = idOf(widths);
  return id === idOf(libraryBreakpoints.widths) ? libraryBreakpoints : { id, widths };
}

export function breakpointsOf(theme: OsechiTheme): BreakpointSet {
  const known = setsByTheme.get(theme);
  if (known !== undefined) return known;
  const set = setOf(theme);
  setsByTheme.set(theme, set);
  return set;
}

import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference, weekdaysReference } from "#/spec/look/reference.ts";

const row = fixture("WeekdaysRow", {});
const at = { part: "weekday" } as const;

export const weekdaysRowLook: LookSpec = [
  looks(row, "font-size", weekdaysReference.fontSize, undefined, { at }),
  looks(row, "font-weight", weekdaysReference.fontWeight, undefined, { at }),
  looks(row, "line-height", weekdaysReference.lineHeight, undefined, { at }),
  looks(row, "padding-bottom", weekdaysReference.paddingBottom, undefined, { at }),
  looks(row, "padding-top", "0px", undefined, { at }),
  looks(row, "padding-inline-start", "0px", undefined, { at }),
  looks(row, "text-align", "center", undefined, { at }),
  looks(row, "white-space", "nowrap", undefined, { at }),
  looks(row, "overflow", "hidden", undefined, { at }),
  looks(row, "text-overflow", "ellipsis", undefined, { at }),
  ...schemes.map((scheme) =>
    looks(row, "color", visualReference[scheme].muted, undefined, { at, scheme }),
  ),
];

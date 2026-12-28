import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import {
  dayReference,
  monthReference,
  schemes,
  visualReference,
  weekdaysReference,
} from "#/spec/look/reference.ts";

const month = fixture("Month", { month: "2022-04-02", withWeekNumbers: true });
const weekNumber = { part: "weekNumber" } as const;

export const monthLook: LookSpec = [
  looks(month, "width", dayReference.side, undefined, { at: { part: "day" } }),
  looks(month, "font-size", weekdaysReference.fontSize, undefined, { at: { part: "weekday" } }),
  looks(month, "padding-bottom", weekdaysReference.paddingBottom, undefined, {
    at: { part: "weekday" },
  }),
  looks(month, "padding-top", monthReference.cellSpacing, undefined, { at: { part: "monthCell" } }),
  looks(month, "width", dayReference.side, undefined, { at: weekNumber }),
  looks(month, "font-size", monthReference.weekNumberFontSize, undefined, { at: weekNumber }),
  looks(month, "font-weight", monthReference.weekNumberFontWeight, undefined, { at: weekNumber }),
  looks(month, "text-align", "center", undefined, { at: weekNumber }),
  looks(month, "padding-top", "0px", undefined, { at: weekNumber }),
  ...schemes.map((scheme) =>
    looks(month, "color", visualReference[scheme].muted, undefined, { at: weekNumber, scheme }),
  ),
];

import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { calendarHeaderReference, dateListReference } from "#/spec/look/reference.ts";

const level = fixture("YearLevel", { year: "2022-04-11" });

export const yearLevelLook: LookSpec = [
  looks(level, "height", calendarHeaderReference.controlSide, undefined, {
    at: { part: "calendarHeaderControl" },
  }),
  looks(level, "font-size", calendarHeaderReference.fontSize, undefined, {
    at: { part: "calendarHeaderLevel" },
  }),
  looks(level, "width", dateListReference.width, undefined, { at: { part: "monthsListControl" } }),
];

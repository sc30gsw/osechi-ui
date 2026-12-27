import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { dateListReference } from "#/spec/look/reference.ts";

const list = (props: Partial<PropsOf<"QuartersList">> = {}) =>
  fixture("QuartersList", { year: "2022-04-11", ...props });

export const quartersListLook: LookSpec = [
  looks(list(), "padding-top", dateListReference.cellPadding, undefined, { at: { part: "cell" } }),
  looks(list({ withCellSpacing: false }), "padding-top", "0px", undefined, {
    at: { part: "cell" },
  }),
  looks(list(), "width", dateListReference.quarterWidth, undefined, { at: { part: "control" } }),
];

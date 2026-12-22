import { expectTypeOf, test } from "vite-plus/test";
import type { defineVariables } from "#/src/variables.ts";

type Gap<Property extends string> = { kind: "length"; responsive: true; property: Property };
type RowGapWithin<Name extends string> = {
  "probe-gap": Gap<"gap">;
  "probe-row-gap": Gap<"row-gap"> & { within: Name };
};
type RowsGiven<Rows extends Parameters<typeof defineVariables>[1]> = Parameters<
  typeof defineVariables<Rows>
>[1];

test("defineVariables takes a row whose within names another row of the group, and refuses one whose within names no row", () => {
  expectTypeOf<RowGapWithin<"probe-gap">>().toExtend<RowsGiven<RowGapWithin<"probe-gap">>>();
  expectTypeOf<RowGapWithin<"probe-gpa">>().not.toExtend<RowsGiven<RowGapWithin<"probe-gpa">>>();
});

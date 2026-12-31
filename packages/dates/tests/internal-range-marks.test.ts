import { expect, test } from "vite-plus/test";
import { rangeMarks } from "#/src/internal-range-marks.ts";

const none = { selected: false, inRange: false, firstInRange: false, lastInRange: false };
const every = { selected: true, inRange: true, firstInRange: true, lastInRange: true };

test.each([
  [{}, none],
  [{ selected: true }, { ...none, selected: true }],
  [{ inRange: true }, { ...none, inRange: true }],
  [{ firstInRange: true }, { ...none, firstInRange: true }],
  [{ lastInRange: true }, { ...none, lastInRange: true }],
  [{ ...every, disabled: true }, none],
])("a control given %o is marked %o", (props, marks) => {
  expect(rangeMarks(props)).toEqual(marks);
});

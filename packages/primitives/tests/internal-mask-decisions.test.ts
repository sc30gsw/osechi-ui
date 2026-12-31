import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { layoutFor } from "#/src/internal-mask.ts";
import {
  changeBetween,
  editedField,
  emptyField,
  type MaskRules,
  redoneField,
  undoneField,
  viewOfField,
} from "#/src/internal-mask-decisions.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const rules: MaskRules = {
  layoutOf: (raw) => layoutFor({ mask: "99-99" }, raw),
  alwaysShowMask: false,
  showMaskOnFocus: false,
  autoClear: false,
};

test("a change between two texts, put back into the first, gives the second, for every caret after what was written", async (context) => {
  const text = fc.stringMatching(/^[ab]{0,6}$/);
  await assertProperty(
    context,
    fc.property(text, text, text, text, (head, taken, written, tail) => {
      const before = head + taken + tail;
      const after = head + written + tail;
      const { start, end, inserted } = changeBetween(before, after, head.length + written.length);
      expect(before.slice(0, start) + inserted + before.slice(end)).toBe(after);
      expect(start + inserted.length).toBeLessThanOrEqual(head.length + written.length);
    }),
  );
});

test("empty slots show with focus once there is a value, when showMaskOnFocus is off", () => {
  const shown = (raw: string, focused: boolean) =>
    viewOfField({ ...emptyField, focused, raw }, rules).display;
  expect([shown("", true), shown("1", true), shown("1", false)]).toEqual(["", "1_-__", "1"]);
});

test("an edit undone and redone comes back, with its caret, and nothing is left past either end", () => {
  const typed = editedField(emptyField, { start: 0, end: 0, asks: { insert: "12" } }, 0, rules);
  if (!typed) throw new Error("the edit changed nothing");
  const { field } = typed;
  const undone = undoneField(field, 3, rules);
  if (!undone) throw new Error("the edit left nothing to undo");
  const redone = redoneField(undone.field, undone.caret, rules);
  expect([undone.field.raw, undone.caret, redone]).toEqual(["", 0, { field, caret: 3 }]);
  expect([undoneField(undone.field, 0, rules), redoneField(field, 3, rules)]).toEqual([
    undefined,
    undefined,
  ]);
});

import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { layoutFor } from "#/src/internal-mask.ts";
import {
  carriedEdit,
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

test("empty slots show with focus only once an edit leaves a value, when showMaskOnFocus is off", () => {
  const shown = (raw: string, editedSinceFocus: boolean) =>
    viewOfField({ ...emptyField, focused: true, raw, editedSinceFocus }, rules).display;
  expect([shown("", true), shown("1", false), shown("1", true)]).toEqual(["", "1", "1_-__"]);
});

test("an edit undone and redone comes back, with its caret, and nothing is left past either end", () => {
  const { field } = editedField(emptyField, { raw: "12", caret: 3 }, 0, rules);
  const undone = undoneField(field, 3, rules);
  if (!undone) throw new Error("the edit left nothing to undo");
  const redone = redoneField(undone.field, undone.caret, rules);
  expect([undone.field.raw, undone.caret, redone]).toEqual(["", 0, { field, caret: 3 }]);
  expect([undoneField(undone.field, 0, rules), redoneField(field, 3, rules)]).toEqual([
    undefined,
    undefined,
  ]);
});

test("an edit made in the text of one mask keeps its characters before the caret in the next", () => {
  const view = (mask: string) =>
    viewOfField(
      { ...emptyField, raw: "12" },
      { ...rules, layoutOf: (raw) => layoutFor({ mask }, raw) },
    );
  const carets = [0, 1, 3, 4].map(
    (caret) => carriedEdit({ raw: "123", caret }, view("99-99"), view("(9) 999")).caret,
  );
  expect(carets).toEqual([1, 4, 5, 6]);
});

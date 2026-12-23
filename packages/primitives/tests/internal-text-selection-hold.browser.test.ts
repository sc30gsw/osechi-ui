import { expect, test } from "vite-plus/test";
import { selectionStarts } from "#/spec/gestures.ts";
import { holdTextSelection } from "#/src/internal-text-selection-hold.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { box, html } from "#/tests/support/dom.ts";

test("holdTextSelection stops a selection from starting anywhere but in what the user edits, until it is let go", () => {
  const text = box("text");
  const editable = html("<div contenteditable><b>bold</b></div>");
  const locked = html('<div contenteditable="false">locked</div>');
  const places = [text, editable.querySelector("b"), locked, html("<input>"), html("<textarea>")];
  const starts = () => places.map((place) => place !== null && selectionStarts(place));
  const release = mount(() => holdTextSelection(document));

  expect(starts()).toEqual([false, true, false, true, true]);
  release();
  expect(starts()).toEqual([true, true, true, true, true]);
});

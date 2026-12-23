import { expect, test } from "vite-plus/test";
import { nativeDragStarts, selectionStarts } from "#/spec/gestures.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { box, html } from "#/tests/support/dom.ts";

test("holdNativeGestures stops a selection from starting anywhere but in what the user edits, until it is let go", () => {
  const text = box("text");
  const editable = html("<div contenteditable><b>bold</b></div>");
  const locked = html('<div contenteditable="false">locked</div>');
  const places = [text, editable.querySelector("b"), locked, html("<input>"), html("<textarea>")];
  const starts = () => places.map((place) => place !== null && selectionStarts(place));
  const release = mount(() => holdNativeGestures(document));

  expect(starts()).toEqual([false, true, false, true, true]);
  release();
  expect(starts()).toEqual([true, true, true, true, true]);
});

test("holdNativeGestures stops a native drag from starting anywhere, a field included, until it is let go", () => {
  const places = [box("text"), html("<img alt='chart'>"), html("<input>")];
  const starts = () => places.map(nativeDragStarts);
  const release = mount(() => holdNativeGestures(document));

  expect(starts()).toEqual([false, false, false]);
  release();
  expect(starts()).toEqual([true, true, true]);
});

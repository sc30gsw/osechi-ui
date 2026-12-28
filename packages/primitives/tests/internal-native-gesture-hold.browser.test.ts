import { expect, test } from "vite-plus/test";
import { mouse, nativeDragStarts, selectionStarts } from "#/spec/gestures.ts";
import { holdNativeGestures } from "#/src/internal-native-gesture-hold.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { box, html } from "#/tests/support/dom.ts";

function heldFrom(pressed: Element): () => void {
  const held: { release?: () => void } = {};
  const release = mount(() => {
    pressed.addEventListener("mousedown", (press) => (held.release = holdNativeGestures(press)), {
      once: true,
    });
    mouse(pressed, "mousedown");
    return () => held.release?.();
  });
  return release;
}

test("holdNativeGestures stops a selection from starting anywhere but in what the user edits, until it is let go", () => {
  const text = box("text");
  const editable = html("<div contenteditable><b>bold</b></div>");
  const locked = html('<div contenteditable="false">locked</div>');
  const bold = editable.querySelector("b");
  const places = [text, bold, bold?.firstChild, locked, html("<input>"), html("<textarea>")];
  const starts = () => places.map((place) => place instanceof Node && selectionStarts(place));
  const release = heldFrom(box("pressed"));

  expect(starts()).toEqual([false, true, true, false, true, true]);
  release();
  expect(starts()).toEqual(places.map(() => true));
});

test("holdNativeGestures stops a native drag from starting anywhere, a field included, until it is let go", () => {
  const places = [box("text"), html("<img alt='chart'>"), html("<input>")];
  const starts = () => places.map(nativeDragStarts);
  const release = heldFrom(box("pressed"));

  expect(starts()).toEqual([false, false, false]);
  release();
  expect(starts()).toEqual([true, true, true]);
});

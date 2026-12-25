import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createMaskField } from "#/src/internal-mask-field.ts";
import { flush, mount, watch } from "#/tests/support/browser-harness.ts";

test("a change is staged at once and shown by the accessors after the flush", () => {
  const field = mount(() => createMaskField({ mask: "9-9" }));

  field.change((staged) => ({ ...staged, raw: "12" }));
  expect([field.staged().raw, field.shown().display, field.raw()]).toEqual(["12", "1-2", ""]);
  flush();
  expect([field.raw(), field.display(), field.complete()]).toEqual(["12", "1-2", true]);
});

test("the text follows a mask that changes, and an accessor whose value is the same is not told", () => {
  const [mask, setMask] = createSignal("9-9");
  const { field, raws } = mount(() => {
    const field = createMaskField({ mask });
    return { field, raws: watch(field.raw) };
  });
  field.change((staged) => ({ ...staged, raw: "12" }));
  flush();

  setMask("(99)");
  flush();
  expect([field.display(), raws]).toEqual(["(12)", ["", "12"]]);
});

test("a text is read with transform before the slots test it", () => {
  const field = mount(() =>
    createMaskField({ mask: "A-A", transform: (char) => char.toUpperCase() }),
  );
  expect([field.incoming("ab"), field.rawIn("a-b")]).toEqual(["AB", "AB"]);
});

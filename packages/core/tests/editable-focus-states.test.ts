import { expect, test } from "vite-plus/test";
import { focusAfterExit, startsEdit } from "#/src/editable-focus-states.ts";

const clicked = { activationMode: "click", locked: false } as const;

test("a press of any kind starts no edit on a preview that is locked or that nothing activates", () => {
  const presses = ["focus", "click", "dblclick", "key"] as const;
  const started = (preview: Parameters<typeof startsEdit>[1]) =>
    presses.filter((press) => startsEdit(press, preview));
  expect(started(clicked)).toEqual(["click", "key"]);
  expect(started({ ...clicked, locked: true })).toEqual([]);
  expect(started({ activationMode: "none", locked: false })).toEqual([]);
});

test("after an edit the focus goes to the final element, else to a preview that takes presses, else to the first control", () => {
  expect(focusAfterExit(true, clicked)).toBe("final");
  expect(focusAfterExit(false, clicked)).toBe("preview");
  expect(focusAfterExit(false, { ...clicked, locked: true })).toBe("first");
});

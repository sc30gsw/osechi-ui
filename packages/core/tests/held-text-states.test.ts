import { describe, expect, test } from "vite-plus/test";
import { lookAfter, textToShow } from "#/src/held-text-states.ts";

describe("the text a field shows", () => {
  test("is its own while the app holds none, and the app's text otherwise", () => {
    expect(textToShow(undefined, "typed")).toBe("typed");
    expect(textToShow("held", "typed")).toBe("held");
    expect(textToShow(["a", "b"], "")).toBe("a,b");
    expect(textToShow("1", "1.0")).toBe("1");
  });

  test.for([
    ["1.0", 1, "1.0"],
    ["1.", "1", "1."],
    ["2", 1, "1"],
    ["", 0, "0"],
    ["0", "", ""],
  ] as const)("of a number field with %j typed and %j held is %j", ([typed, held, shown]) => {
    expect(textToShow(held, typed, true)).toBe(shown);
  });

  test("is not looked at while text is composed, or while an edit is unfinished", () => {
    const now = { composing: false, looksAfterEdits: true, unfinished: false };
    expect(lookAfter("input", now)).toBe("now");
    expect(lookAfter("compositionend", now)).toBe("later");
    expect(lookAfter("input", { ...now, composing: true })).toBe("none");
    expect(lookAfter("input", { ...now, unfinished: true })).toBe("none");
    expect(lookAfter("input", { ...now, looksAfterEdits: false })).toBe("none");
    expect(lookAfter("change", { ...now, unfinished: true })).toBe("later");
  });
});

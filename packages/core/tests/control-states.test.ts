import { NotReadyError } from "solid-js";
import { describe, expect, test } from "vite-plus/test";
import { askedAfter } from "#/src/delayed-hover-states.ts";
import { lookAfter, textToShow } from "#/src/held-text-states.ts";
import { claimStep, inputLook } from "#/src/input-states.ts";
import { stackAfter } from "#/src/modal-stack.ts";
import { optionToShow } from "#/src/native-select-states.ts";
import { newestOf } from "#/src/newest-of.ts";
import { answerTo } from "#/src/popover-states.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";
import { edgesStillHeld } from "#/src/scroll-area-states.ts";
import { transitionStep } from "#/src/transition-states.ts";

test("a hover with no delay, or a delay of zero, asks at once, and any other waits", () => {
  expect(askedAfter("open", undefined)).toEqual({ runs: "open", waits: undefined });
  expect(askedAfter("open", 0)).toEqual({ runs: "open", waits: undefined });
  expect(askedAfter("close", 1)).toEqual({ runs: undefined, waits: "close" });
});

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

test("an input shows its error before its success, and either only with that look on", () => {
  const plain = { error: false, success: false, withErrorStyles: true, withSuccessStyles: true };
  expect(inputLook(plain)).toBe("rest");
  expect(inputLook({ ...plain, error: true, success: true })).toBe("error");
  expect(inputLook({ ...plain, error: true, success: true, withErrorStyles: false })).toBe("rest");
  expect(inputLook({ ...plain, success: true })).toBe("success");
  expect(inputLook({ ...plain, success: true, withSuccessStyles: false })).toBe("rest");
});

test("the field of a wrapper changes hands only when its first input leaves or the first one comes", () => {
  expect(claimStep([], { joins: "a" })).toEqual({ alive: ["a"], holderChanged: true });
  expect(claimStep(["a"], { joins: "b" })).toEqual({ alive: ["a", "b"], holderChanged: false });
  expect(claimStep(["a", "b"], { leaves: "b" })).toEqual({ alive: ["a"], holderChanged: false });
  expect(claimStep(["a", "b"], { leaves: "a" })).toEqual({ alive: ["b"], holderChanged: true });
});

test("closing every modal of an empty stack is no change", () => {
  const empty: readonly string[] = [];
  expect(stackAfter(empty, { closesAll: true })).toBe(empty);
  expect(stackAfter(["a", "b"], { closesAll: true })).toEqual([]);
});

test("a select whose held value has no option shows the first enabled option, or what it shows when none is", () => {
  const option = (value: string, disabled = false) => ({ value, disabled });
  expect(optionToShow("gone", [option("a", true), option("b")], 0)).toBe(1);
  expect(optionToShow("gone", [option("a", true), option("b", true)], 1)).toBe(1);
  expect(optionToShow("a", [option("a", true), option("b")], 1)).toBe(0);
  expect(optionToShow(undefined, [option("a"), option("b")], 1)).toBe(1);
});

test("the newest value is what stands in for it only while it loads", () => {
  const raising = (error: unknown) => () => {
    throw error;
  };
  expect(newestOf(() => "now", raising(new Error("unread")))).toBe("now");
  expect(newestOf(raising(new NotReadyError(undefined)), () => "before")).toBe("before");
  expect(newestOf(raising(new Error("broken")), () => "before")).toBeUndefined();
});

test("Escape pressed outside the dropdown asks a popover for nothing, open or closed", () => {
  const settings = {
    controlled: false,
    disabled: false,
    closeOnEscape: true,
    closeOnClickOutside: true,
  };
  const nothing = { asksFor: undefined, dismisses: false, returnsFocus: false };
  expect(answerTo("escape-elsewhere", true, settings)).toEqual(nothing);
  expect(answerTo("escape-elsewhere", false, settings)).toEqual(nothing);
});

test("an edge is still held only while the scroll stays at it", () => {
  const at = (start: boolean, end: boolean) => ({ start, end });
  expect(edgesStillHeld(at(true, true), at(false, true))).toEqual(at(false, true));
  expect(edgesStillHeld(at(false, true), at(true, false))).toEqual(at(false, false));
  expect(edgesStillHeld(at(true, false), at(true, true))).toEqual(at(true, false));
});

test("a transition at rest stays there and calls nothing", () => {
  const rest = { phase: "entered", stage: "rest" } as const;
  expect(transitionStep(rest, true, false)).toEqual({ ...rest, calls: [] });
});

test("a key that moves nothing in a list is not handled, nor is any key in an empty list", () => {
  const down = { vertical: true, rightToLeft: false, loop: true };
  expect(stepPastDisabled([false, false], 0, "a", down, "everyMove")).toEqual({ handled: false });
  expect(stepPastDisabled([], -1, "Home", down, "everyMove")).toEqual({ handled: false });
});

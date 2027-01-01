import { NotReadyError } from "solid-js";
import { expect, test } from "vite-plus/test";
import { askedAfter } from "#/src/delayed-hover-states.ts";
import { claimStep, inputLook } from "#/src/input-states.ts";
import { stackAfter } from "#/src/modal-stack.ts";
import { optionToShow } from "#/src/native-select-states.ts";
import { newestOf } from "#/src/newest-of.ts";
import { answerTo } from "#/src/popover-states.ts";
import { movementKeys, stepPastDisabled } from "#/src/roving-step.ts";
import { goToThePress } from "#/src/scroll-area-bar-input.ts";
import { edgesStillHeld } from "#/src/scroll-area-states.ts";
import { answerToEdit, textOnceChosen, textToTell } from "#/src/select-states.ts";
import { afterSignal } from "#/src/slider-states.ts";
import { transitionStep } from "#/src/transition-states.ts";

test("a hover with no delay, or a delay of zero, asks at once, and any other waits", () => {
  expect(askedAfter("open", undefined)).toEqual({ runs: "open", waits: undefined });
  expect(askedAfter("open", 0)).toEqual({ runs: "open", waits: undefined });
  expect(askedAfter("close", 1)).toEqual({ runs: undefined, waits: "close" });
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

test("a press outside dismisses an open popover and leaves the focus where the press puts it, and Escape gives it back", () => {
  const settings = {
    controlled: false,
    disabled: false,
    closeOnEscape: true,
    closeOnClickOutside: true,
  };
  const dismissed = { asksFor: false, dismisses: true };
  expect(answerTo("outside-press", true, settings)).toEqual({ ...dismissed, returnsFocus: false });
  expect(answerTo("escape-inside", true, settings)).toEqual({ ...dismissed, returnsFocus: true });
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

test("a list leaves a plain move to its SDK unless it claims every move, and always takes one past a disabled item", () => {
  const across = { vertical: false, rightToLeft: false, loop: false };
  const stepFrom = (disabled: readonly boolean[], claims: "exceptPlainMoves" | "everyMove") =>
    stepPastDisabled(disabled, 0, "ArrowRight", across, claims);
  expect(stepFrom([false, false, false], "exceptPlainMoves")).toEqual({ handled: false });
  expect(stepFrom([false, false, false], "everyMove")).toEqual({ handled: true, to: 1 });
  expect(stepFrom([false, true, false], "exceptPlainMoves")).toEqual({ handled: true, to: 2 });
});

test("the keys that move in a list are the arrows along it, forward first, and Home and End", () => {
  const keys = (vertical: boolean, rightToLeft: boolean) => movementKeys({ vertical, rightToLeft });
  expect(keys(true, true)).toEqual(["ArrowDown", "ArrowUp", "Home", "End"]);
  expect(keys(false, false)).toEqual(["ArrowRight", "ArrowLeft", "Home", "End"]);
  expect(keys(false, true)).toEqual(["ArrowLeft", "ArrowRight", "Home", "End"]);
});

test("a press on a scrollbar says Alt is held only to the scrollbar, and one with Alt held says so to everyone", () => {
  const altHeardAt = (altKey: boolean) => {
    const press = Object.assign(new Event("pointerdown"), { altKey }) as PointerEvent;
    const scrollbar = new EventTarget();
    const heard: boolean[] = [];
    scrollbar.addEventListener("pointerdown", () => {
      goToThePress(press);
      heard.push(press.altKey);
    });
    scrollbar.dispatchEvent(press);
    return [...heard, press.altKey];
  };
  expect(altHeardAt(false)).toEqual([true, false]);
  expect(altHeardAt(true)).toEqual([true, true]);
});

test("a typed text stays while the chosen option gets its label, and goes once another label or option is chosen", () => {
  const typed = { typed: "ap", value: 1, label: undefined };
  expect(textOnceChosen(typed, { value: 1, label: "Apple" }).typed).toBe("ap");
  expect(textOnceChosen({ ...typed, label: "Apple" }, { value: 1, label: "Pear" })).toEqual({
    typed: undefined,
    value: 1,
    label: "Pear",
  });
  expect(textOnceChosen(typed, { value: 2, label: "Pear" }).typed).toBeUndefined();
});

test("a select tells the app its option's label, but not one the app shows already, and never what was typed", () => {
  const chosen = { typed: undefined, value: 1, label: "Apple" };
  expect(textToTell(chosen, "")).toBe("Apple");
  expect(textToTell(chosen, "Apple")).toBeUndefined();
  expect(textToTell({ ...chosen, typed: "ap" }, "a")).toBeUndefined();
});

test("an edit of a select's field is refused when it is read-only or cannot search, and a script's text only chooses", () => {
  const select = { searchable: true, readOnly: false, named: false };
  expect(answerToEdit("typed", select)).toBe("search");
  expect(answerToEdit("written", select)).toBe("refuse");
  expect(answerToEdit("typed", { ...select, searchable: false })).toBe("refuse");
  expect(answerToEdit("filled", { ...select, named: true })).toBe("choose");
  expect(answerToEdit("filled", { ...select, named: true, readOnly: true })).toBe("refuse");
});

test("a slider holds a press until it drags, ends a drag with its last value, and ends each key at once", () => {
  expect(afterSignal("resting", { name: "press" }, false)).toEqual({ drag: "pressed" });
  expect(afterSignal("pressed", { name: "release" }, false)).toEqual({ drag: "resting" });
  expect(afterSignal(4, { name: "release" }, false)).toEqual({ drag: "resting", end: 4 });
  expect(afterSignal(4, { name: "release" }, true)).toEqual({ drag: "resting" });
  const key = { name: "key", to: 7 } as const;
  expect(afterSignal("resting", key, false)).toEqual({ drag: "resting", change: 7, end: 7 });
  expect(afterSignal(4, key, false)).toEqual({ drag: 7, change: 7, end: 7 });
});

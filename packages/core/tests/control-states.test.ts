import { NotReadyError } from "solid-js";
import { expect, test } from "vite-plus/test";
import { askedAfter } from "#/src/delayed-hover-states.ts";
import { claimStep, inputLook } from "#/src/input-states.ts";
import { stackAfter } from "#/src/modal-stack.ts";
import { optionToShow } from "#/src/native-select-states.ts";
import { newestOf } from "#/src/newest-of.ts";
import { cellAfter, cellBefore, focusMoved, neverFocused } from "#/src/pin-focus-states.ts";
import { answerTo } from "#/src/popover-states.ts";
import { movementKeys, stepPastDisabled } from "#/src/roving-step.ts";
import { goToThePress } from "#/src/scroll-area-bar-input.ts";
import { edgesAt, edgesStillHeld, tellsOverflow } from "#/src/scroll-area-states.ts";
import { hearsHandler, idOnThePart, idToldTheSdk, stopsDispatch } from "#/src/seam-states.ts";
import { answerToEdit, textOnceChosen, textToTell } from "#/src/select-states.ts";
import { afterSignal } from "#/src/slider-states.ts";
import { headingsAtPlaces } from "#/src/table-of-contents-states.ts";
import { lookAttributes, memberLook } from "#/src/tabs-context.ts";
import { requestOfAKeyThatStays } from "#/src/tabs-request.ts";
import { countedAt, leftAt, progressOf } from "#/src/timer-span.ts";
import { idleTimer, ticked } from "#/src/timer-states.ts";
import { type TransitionRun, transitionStart, transitionStep } from "#/src/transition-states.ts";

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

test("a transition starts with its delay, then with a frame or at once, and not at all where it is there already", () => {
  const start = (instant: boolean, delayed: boolean) =>
    transitionStart("exited", true, { instant, delayed });
  expect(start(false, true)).toEqual({ phase: "exited", stage: "delay" });
  expect(start(false, false)).toEqual({ phase: "exited", stage: "first-frame" });
  expect(start(true, false)).toEqual({ phase: "exited", stage: "at-once" });
  expect(transitionStart("entered", true, { instant: false, delayed: true })).toEqual({
    phase: "entered",
    stage: "rest",
  });
});

test("a transition waits, shows its hidden side for a frame, tells its start, and tells its end as it comes to rest", () => {
  const stepsOf = (mounted: boolean, instant: boolean) => {
    let run: TransitionRun = { phase: mounted ? "exited" : "entered", stage: "delay" };
    const steps: string[] = [];
    while (run.stage !== "rest") {
      const { calls, ...next } = transitionStep(run, mounted, instant);
      run = next;
      steps.push([run.phase, run.stage, ...calls].join(" "));
    }
    return steps;
  };
  expect(stepsOf(true, false)).toEqual([
    "exited first-frame",
    "pre-entering second-frame",
    "entering running onEnter",
    "entered rest onEntered",
  ]);
  expect(stepsOf(false, false)).toEqual([
    "entered first-frame",
    "pre-exiting second-frame",
    "exiting running onExit",
    "exited rest onExited",
  ]);
  expect(stepsOf(true, true)).toEqual(["exited at-once", "entered rest onEnter onEntered"]);
  expect(stepsOf(false, true)).toEqual(["entered at-once", "exited rest onExit onExited"]);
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

test("a field of cells that never had the focus is entered at its first cell, or from behind at its last", () => {
  expect(cellAfter(neverFocused)).toBe(0);
  expect(cellBefore(neverFocused, 4)).toBe(3);
  const left = focusMoved({ now: 2, last: 2 }, neverFocused.now);
  expect([cellAfter(left), cellBefore(left, 4)]).toEqual([3, 1]);
});

test("a scroll of one pixel has left the edge it began at, and one that stops a pixel short has reached the other", () => {
  const edges = (before: number, after: number, beginsAtEnd: boolean) =>
    edgesAt({ before, after, beginsAtEnd });
  expect(edges(1, 9, false)).toEqual({ start: false, end: false });
  expect(edges(9, 1, false)).toEqual({ start: false, end: true });
  expect(edges(9, 1, true)).toEqual({ start: false, end: false });
  expect(edges(1, 9, true)).toEqual({ start: true, end: false });
});

test("an area tells of its overflow only when it changes", () => {
  expect(tellsOverflow(false, true)).toBe(true);
  expect(tellsOverflow(true, false)).toBe(true);
  expect(tellsOverflow(true, true)).toBe(false);
});

test("the id an app gives a part is over the component's, and both are over the SDK's", () => {
  expect(idToldTheSdk("app", "component")).toBe("app");
  expect(idToldTheSdk(undefined, "component")).toBe("component");
  expect(idOnThePart("app", "component", "sdk")).toBe("app");
  expect(idOnThePart(undefined, "component", "sdk")).toBe("component");
  expect(idOnThePart(undefined, undefined, "sdk")).toBe("sdk");
});

test("the handler that prevents the default is the last that hears the event, and only the SDK's leaves one that came prevented", () => {
  expect(stopsDispatch(false, true)).toBe(true);
  expect(stopsDispatch(true, true)).toBe(false);
  expect(stopsDispatch(false, false)).toBe(false);
  expect(hearsHandler(false, true, false)).toBe(true);
  expect(hearsHandler(true, true, false)).toBe(false);
  expect(hearsHandler(true, false, false)).toBe(true);
  expect(hearsHandler(false, false, true)).toBe(false);
});

const tabsLook = (
  variant: Parameters<typeof lookAttributes>[0]["variant"],
  given: Partial<Parameters<typeof lookAttributes>[0]> = {},
) => ({
  variant,
  orientation: undefined,
  placement: "left" as const,
  inverted: false,
  ...given,
});

const listPlaces = [
  {},
  { orientation: "horizontal" },
  { inverted: true },
  { orientation: "vertical" },
  { orientation: "vertical", placement: "right", inverted: true },
] as const;

const sidesOf = (variant: Parameters<typeof tabsLook>[0]) =>
  listPlaces.map((place) => {
    const { line, open } = lookAttributes(tabsLook(variant, place));
    return { line, open };
  });

test.each(["default", "inset"] as const)(
  "the line of %s tabs is between the list and its panels, and on the outer side of a vertical list",
  (variant) => {
    expect(sidesOf(variant)).toEqual([
      { line: "block-end" },
      { line: "block-end" },
      { line: "block-start" },
      { line: "inline-start" },
      { line: "inline-end" },
    ]);
  },
);

test("the line of outline tabs and the open side of enclosed ones are where the panels are, and no other look has either", () => {
  const towardsThePanels = [
    "block-end",
    "block-end",
    "block-start",
    "inline-end",
    "inline-start",
  ] as const;
  expect(sidesOf("outline")).toEqual(towardsThePanels.map((line) => ({ line })));
  expect(sidesOf("enclosed")).toEqual(towardsThePanels.map((open) => ({ open })));
  for (const variant of ["pills", "pill-compact", "contained"] as const) {
    expect(sidesOf(variant), variant).toEqual(listPlaces.map(() => ({})));
  }
});

test("placement is told only of vertical tabs, and inverted only of horizontal ones", () => {
  const told = listPlaces.map((place) => {
    const { variant, placement, inverted } = lookAttributes(tabsLook("pills", place));
    return { variant, placement, inverted };
  });
  expect(told).toEqual([
    { variant: "pills", inverted: false },
    { variant: "pills", inverted: false },
    { variant: "pills", inverted: true },
    { variant: "pills", placement: "left", inverted: false },
    { variant: "pills", placement: "right", inverted: false },
  ]);
});

test("a tab with a variant of its own draws its line where the line of its list is, and on its own side in a list with none", () => {
  const vertical = { orientation: "vertical" } as const;
  const lineOf = (list: Parameters<typeof tabsLook>[0], own?: Parameters<typeof tabsLook>[0]) =>
    memberLook(tabsLook(list, vertical), own).line;
  expect(lineOf("outline", "default")).toBe("inline-end");
  expect(lineOf("default", "outline")).toBe("inline-start");
  expect(lineOf("pills", "outline")).toBe("inline-end");
  expect(lineOf("outline", "pills")).toBeUndefined();
  expect(lineOf("outline")).toBe("inline-end");
  expect(memberLook(tabsLook("outline", vertical), "pills")).toMatchObject({
    variant: "pills",
    placement: "left",
  });
});

test("a key that stays on the selected tab deselects it only where that is allowed, and Home and End never do", () => {
  expect(requestOfAKeyThatStays("a", "a", "ArrowRight", true)).toBeNull();
  expect(requestOfAKeyThatStays("a", "a", "ArrowRight", false)).toBe("a");
  expect(requestOfAKeyThatStays("a", "b", "ArrowRight", true)).toBe("a");
  expect(requestOfAKeyThatStays("a", "a", "Home", true)).toBe("a");
  expect(requestOfAKeyThatStays("a", "a", "End", true)).toBe("a");
});

test("a heading read from the page joins the first heading at its place only when that one has no id and no other has the one read", () => {
  const getNode = () => {
    throw new Error("no element is read");
  };
  const heading = (id?: string) => ({
    depth: 2,
    value: "Heading",
    ...(id !== undefined && { id }),
  });
  const read = (ids: readonly (string | undefined)[]) =>
    ids.map((id) => ({ ...heading(id), getNode }));
  const joined = (
    initial: readonly (string | undefined)[],
    ids: readonly (string | undefined)[],
  ) => [...headingsAtPlaces(initial.map(heading), read(ids))];

  expect(joined([undefined, undefined], ["a", "b"])).toEqual([
    ["a", 0],
    ["b", 1],
  ]);
  expect(joined(["first", undefined], ["a", "b"])).toEqual([["b", 1]]);
  expect(joined([undefined, "a"], ["a", "b"])).toEqual([]);
  expect(joined([undefined, undefined, undefined], ["a", undefined])).toEqual([["a", 0]]);
});

test("a timer's progress goes from 0 to 1 between its start and its end, up or down, and is 0 or 1 where there is nothing to count", () => {
  const up = { countdown: false, start: 1000, target: 5000, interval: 1000 };
  const down = { countdown: true, start: 8000, target: undefined, interval: 1000 };
  expect([1000, 2000, 5000, 9000, 0].map((shown) => progressOf(shown, up))).toEqual([
    0, 0.25, 1, 1, 0,
  ]);
  expect([8000, 6000, 0].map((shown) => progressOf(shown, down))).toEqual([0, 0.25, 1]);
  expect([countedAt(3000, up), countedAt(3000, down)]).toEqual([2000, 5000]);
  expect(progressOf(1000, { ...up, target: 1000 })).toBe(1);
  expect(progressOf(1000, { ...up, target: undefined })).toBe(0);
  expect([leftAt(3000, up), leftAt(3000, down)]).toEqual([2000, 3000]);
});

test("a countdown that starts below its target has not reached it from above, so it is over", () => {
  const over = { countdown: true, start: 1000, target: 5000, interval: 1000 };
  expect(progressOf(1000, over)).toBe(1);
  expect(progressOf(6000, over)).toBe(0);
});

test("a timer that does not run is idle, and a tick that comes late leaves it as it is", () => {
  const settings = { countdown: false, start: 1000, target: undefined, interval: 1000 };
  const idle = idleTimer(settings);
  expect(idle).toEqual({ phase: "idle", at: 1000, shown: 1000 });
  expect(ticked(idle, 5000, settings)).toBe(idle);
});

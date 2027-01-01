import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { clockByHand, pageVisibility, undoButton } from "#/tests/support/undo-button.tsx";

test("a press acts at once and the button becomes the undo, with the seconds left going down", () => {
  const passes = clockByHand();
  const undo = undoButton();

  expect([undo.phase(), undo.label()]).toEqual(["idle", "Archive"]);
  undo.press();
  expect([undo.calls, undo.phase(), undo.label(), undo.seconds()]).toEqual([
    ["act"],
    "undoable",
    "Undo",
    "6",
  ]);
  passes(1000);
  expect(undo.seconds()).toBe("5");
});

test("a press within the time takes the action back, and nothing settles later", () => {
  const passes = clockByHand();
  const undo = undoButton();

  undo.press();
  passes(5999);
  undo.press();
  expect([undo.calls, undo.phase(), undo.label()]).toEqual([["act", "undo"], "idle", "Archive"]);
  passes(60_000);
  expect(undo.calls).toEqual(["act", "undo"]);
  undo.press();
  expect(undo.seconds()).toBe("6");
});

test("the end of the time settles, says so for two seconds, and a press then acts again", () => {
  const passes = clockByHand();
  const undo = undoButton({ settledLabel: "Archived" });

  undo.press();
  passes(6000);
  expect([undo.calls, undo.label()]).toEqual([["act", "settle"], "Archived"]);
  passes(1999);
  expect(undo.label()).toBe("Archived");
  passes(1);
  expect([undo.phase(), undo.label()]).toEqual(["idle", "Archive"]);

  undo.press();
  passes(6000);
  passes(400);
  undo.press();
  expect([undo.calls.slice(2), undo.label()]).toEqual([["act", "settle", "act"], "Undo"]);
  passes(2000);
  expect(undo.label()).toBe("Undo");
});

test("without a settledLabel the button goes back to its own label", () => {
  const passes = clockByHand();
  const undo = undoButton();

  undo.press();
  passes(6000);
  expect([undo.phase(), undo.label()]).toEqual(["settled", "Archive"]);
});

test.each([
  ["the press that acts", () => undefined],
  ["the press that takes back", (undo: ReturnType<typeof undoButton>) => undo.press()],
])("a press less than 300 ms after %s does nothing", (_name, before) => {
  const passes = clockByHand();
  const undo = undoButton();
  undo.press();
  passes(300);
  before(undo);
  const called = undo.calls.length;

  if (called > 1) {
    passes(299);
    undo.press();
    expect(undo.calls).toHaveLength(called);
    passes(1);
  }
  undo.press();
  expect(undo.calls).toHaveLength(called + 1);
});

test("a press that comes just after the time is up does not act again", () => {
  const passes = clockByHand();
  const undo = undoButton();

  undo.press();
  passes(6000);
  passes(299);
  undo.press();
  expect(undo.calls).toEqual(["act", "settle"]);
});

test("Enter held down acts once and does not go back and forth", () => {
  clockByHand();
  const undo = undoButton();
  const held = new KeyboardEvent("keydown", {
    key: "Enter",
    repeat: true,
    bubbles: true,
    cancelable: true,
  });
  const first = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });

  undo.button.dispatchEvent(first);
  undo.button.dispatchEvent(held);
  expect([first.defaultPrevented, held.defaultPrevented]).toEqual([false, true]);
});

test("the pointer and the focus that the press left on the button do not stop the time, and each stops it once it has left and come back", () => {
  const passes = clockByHand();
  const undo = undoButton();
  undo.pointerComes();
  undo.focusComes();
  undo.press();

  passes(1000);
  expect(undo.seconds()).toBe("5");
  for (const [leaves, comes] of [
    [undo.pointerLeaves, undo.pointerComes],
    [undo.focusLeaves, undo.focusComes],
  ] as const) {
    leaves();
    comes();
    expect(undo.isCounting()).toBe(false);
    passes(60_000);
    expect(undo.seconds()).toBe("5");
    leaves();
    expect(undo.isCounting()).toBe(true);
  }
  passes(5000);
  expect(undo.calls).toEqual(["act", "settle"]);
});

test("the time stops while the page is hidden", () => {
  const passes = clockByHand();
  const undo = undoButton();

  undo.press();
  passes(2500);
  pageVisibility("hidden");
  passes(60_000);
  expect([undo.calls, undo.isCounting()]).toEqual([["act"], false]);
  pageVisibility("visible");
  passes(3499);
  expect(undo.calls).toEqual(["act"]);
  passes(1);
  expect(undo.calls).toEqual(["act", "settle"]);
});

test("a button the app disables under the pointer keeps its time and settles", () => {
  const passes = clockByHand();
  const [disabled, setDisabled] = createSignal(false);
  const undo = undoButton({
    get disabled() {
      return disabled();
    },
  });

  undo.press();
  undo.pointerComes();
  setDisabled(true);
  flush();
  expect(undo.isCounting()).toBe(true);
  passes(6000);
  expect(undo.calls).toEqual(["act", "settle"]);
});

test("a computer that slept past the end settles when the pointer comes, and the time does not start over", () => {
  const passes = clockByHand();
  const undo = undoButton();

  undo.press();
  passes(1000);
  Date.now = (
    (real) => () =>
      real() + 60_000
  )(Date.now);
  undo.pointerComes();
  expect(undo.calls).toEqual(["act", "settle"]);
});

test("a button that leaves the page within the time settles, and one that waits for nothing calls nothing", () => {
  const passes = clockByHand();
  const waiting = undoButton();
  const resting = undoButton();

  waiting.press();
  passes(1000);
  waiting.dispose();
  resting.dispose();
  passes(60_000);
  expect([waiting.calls, resting.calls]).toEqual([["act", "settle"], []]);
});

test("an onAct that takes the button off the page still settles once", () => {
  const passes = clockByHand();
  const held: { dispose: () => void } = { dispose: () => undefined };
  const calls: string[] = [];
  const undo = undoButton({
    onAct: () => {
      calls.push("act");
      held.dispose();
    },
    onSettle: () => calls.push("settle"),
  });
  held.dispose = undo.dispose;

  undo.press();
  passes(60_000);
  expect(calls).toEqual(["act", "settle"]);
});

test("with null the undo stays until it is pressed, and shows no seconds", () => {
  const passes = clockByHand();
  const undo = undoButton({ undoDuration: null });

  undo.press();
  passes(10_000_000);
  expect([undo.phase(), undo.seconds()]).toEqual(["undoable", undefined]);
  undo.press();
  expect(undo.calls).toEqual(["act", "undo"]);
});

test("a new undoDuration counts from the next press that acts", () => {
  const passes = clockByHand();
  const [duration, setDuration] = createSignal(6000);
  const undo = undoButton({
    get undoDuration() {
      return duration();
    },
  });

  undo.press();
  passes(1000);
  setDuration(3000);
  flush();
  undo.pointerComes();
  expect(undo.seconds()).toBe("5");
  undo.press();
  passes(300);
  undo.press();
  expect(undo.seconds()).toBe("3");
});

test("with once it stays settled and disabled, keeps the focus and takes no press", () => {
  const passes = clockByHand();
  const undo = undoButton({ once: true, settledLabel: "Archived" });

  undo.button.focus();
  undo.press();
  passes(6000);
  passes(60_000);
  undo.press();
  expect([undo.calls, undo.label()]).toEqual([["act", "settle"], "Archived"]);
  expect(undo.button.getAttribute("aria-disabled")).toBe("true");
  expect(undo.button.hasAttribute("data-disabled")).toBe(true);
  expect(document.activeElement).toBe(undo.button);
});

test("a submit button sends its form at the press that acts, and not at the one that takes back", () => {
  const passes = clockByHand();
  const undo = undoButton({ type: "submit" });
  const form = document.createElement("form");
  const sent: string[] = [];
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sent.push(undo.phase() ?? "");
  });
  undo.button.before(form);
  form.id = "sent-by-undo";
  undo.button.setAttribute("form", form.id);

  undo.press();
  passes(1000);
  undo.press();
  expect(sent).toHaveLength(1);
});

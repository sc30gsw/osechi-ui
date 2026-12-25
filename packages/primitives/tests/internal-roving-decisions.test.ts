import { expect, test } from "vite-plus/test";
import { firstEnabled, moveOf, settledIndex, targetOf } from "#/src/internal-roving-decisions.ts";

const arrows = ["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"];

function movesOf(
  orientation: "horizontal" | "vertical" | "both",
  direction: "ltr" | "rtl",
  columns = 0,
) {
  const layout = { orientation, direction, loop: true, columns };
  return arrows.map((key) => moveOf({ key, ctrlKey: false }, layout) ?? "nothing").join(" ");
}

test("up, right, down and left make the moves of each orientation and direction in a list, and all four move in a grid of any orientation", () => {
  expect(movesOf("horizontal", "ltr")).toBe("nothing next nothing previous");
  expect(movesOf("horizontal", "rtl")).toBe("nothing previous nothing next");
  expect(movesOf("vertical", "ltr")).toBe("previous nothing next nothing");
  expect(movesOf("vertical", "rtl")).toBe("previous nothing next nothing");
  expect(movesOf("both", "ltr")).toBe("previous next next previous");
  expect(movesOf("both", "rtl")).toBe("previous previous next next");
  for (const orientation of ["horizontal", "vertical", "both"] as const) {
    expect(movesOf(orientation, "ltr", 3)).toBe("above nextInRow below previousInRow");
    expect(movesOf(orientation, "rtl", 3)).toBe("above previousInRow below nextInRow");
    expect(movesOf(orientation, "ltr", 0)).toBe(movesOf(orientation, "ltr"));
  }
});

test("Home and End belong to the whole list, to the row of a grid, and with Ctrl to the whole grid, and any other key moves nothing", () => {
  const moves = [0, 3].map((columns) =>
    [false, true].flatMap((ctrlKey) =>
      ["Home", "End", "Enter"].map((key) =>
        moveOf(
          { key, ctrlKey },
          { orientation: "horizontal", direction: "ltr", loop: true, columns },
        ),
      ),
    ),
  );

  expect(moves).toEqual([
    ["first", "last", undefined, "first", "last", undefined],
    ["firstInRow", "lastInRow", undefined, "first", "last", undefined],
  ]);
});

test("with no enabled item a step stays, the first and last go to item 0, and a settled index keeps an empty list's", () => {
  const allOff = { total: 3, isDisabled: () => true };
  const steps = ["next", "previous", "below", "firstInRow"] as const;

  expect(steps.map((move) => targetOf(move, 1, allOff, { loop: true, columns: 2 }))).toEqual([
    1, 1, 1, 1,
  ]);
  expect([firstEnabled(allOff), targetOf("last", 1, allOff, { loop: true, columns: 0 })]).toEqual([
    0, 0,
  ]);
  expect([settledIndex(2, allOff), settledIndex(7, { ...allOff, total: 0 })]).toEqual([0, 7]);
});

import { expect, test } from "vite-plus/test";
import { type PressStarts, startedOutside, startsAfter } from "#/src/internal-press-decisions.ts";

const none: PressStarts<string> = new Map();
const outside = { target: "page", outside: true };

test("startsAfter leaves the starts it was given as they are, and an inside listener that hears no start adds none", () => {
  const down = startsAfter(none, { type: "down", pointer: 1, start: outside });

  expect([none.size, down.get(1)]).toEqual([0, outside]);
  expect(startsAfter(none, { type: "downInside", pointer: 1 }).size).toBe(0);
  expect(startsAfter(down, { type: "downInside", pointer: 1 }).get(1)?.outside).toBe(false);
  expect(down.get(1)).toEqual(outside);
});

test("startedOutside asks about the page only for a press that started outside", () => {
  const asked: string[] = [];
  const isOnPage = (target: string) => {
    asked.push(target);
    return true;
  };

  expect(startedOutside(undefined, isOnPage)).toBe(false);
  expect(startedOutside({ target: "region", outside: false }, isOnPage)).toBe(false);
  expect(startedOutside(outside, isOnPage)).toBe(true);
  expect(asked).toEqual(["page"]);
});

import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { layoutFor } from "#/src/internal-mask.ts";
import {
  arrowTarget,
  blurredField,
  changeBetween,
  editedField,
  editOfChange,
  emptyField,
  type MaskEdit,
  type MaskRules,
  redoneField,
  undoneField,
  viewOfField,
} from "#/src/internal-mask-decisions.ts";
import type { MaskFormatOptions } from "#/src/types.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const rules: MaskRules = {
  layoutOf: (raw) => layoutFor({ mask: "99-99" }, raw),
  alwaysShowMask: false,
  showMaskOnFocus: false,
  autoClear: false,
};

test("a change between two texts, put back into the first, gives the second, for every caret after what was written", async (context) => {
  const text = fc.stringMatching(/^[ab]{0,6}$/);
  await assertProperty(
    context,
    fc.property(text, text, text, text, (head, taken, written, tail) => {
      const before = head + taken + tail;
      const after = head + written + tail;
      const { start, end, inserted } = changeBetween(before, after, head.length + written.length);
      expect(before.slice(0, start) + inserted + before.slice(end)).toBe(after);
      expect(start + inserted.length).toBeLessThanOrEqual(head.length + written.length);
    }),
  );
});

test("empty slots show with focus once there is a value, when showMaskOnFocus is off", () => {
  const shown = (raw: string, focused: boolean) =>
    viewOfField({ ...emptyField, focused, raw }, rules).display;
  expect([shown("", true), shown("1", true), shown("1", false)]).toEqual(["", "1_-__", "1"]);
});

test("an edit undone and redone comes back, with its caret, and nothing is left past either end", () => {
  const typed = editedField(emptyField, { start: 0, end: 0, asks: { insert: "12" } }, 0, rules);
  if (!typed) throw new Error("the edit changed nothing");
  const { field } = typed;
  const undone = undoneField(field, 3, rules);
  if (!undone) throw new Error("the edit left nothing to undo");
  const redone = redoneField(undone.field, undone.caret, rules);
  expect([undone.field.raw, undone.caret, redone]).toEqual(["", 0, { field, caret: 3 }]);
  expect([undoneField(undone.field, 0, rules), redoneField(field, 3, rules)]).toEqual([
    undefined,
    undefined,
  ]);
});

test("an erasing without a key takes one character at a caret, and all of a longer range", () => {
  const erased = (start: number, end: number, inputType: string) =>
    editOfChange({ start, end, inserted: "" }, inputType);

  expect(erased(1, 2, "deleteContentBackward")).toEqual({ start: 2, end: 2, asks: "backward" });
  expect(erased(1, 2, "deleteContentForward")).toEqual({ start: 1, end: 1, asks: "forward" });
  for (const inputType of ["deleteContentBackward", "deleteContentForward"]) {
    expect(erased(1, 4, inputType)).toEqual({ start: 1, end: 4, asks: "backward" });
  }
});

test("a blur with autoClear leaves an unfinished field of letters empty", () => {
  const letters: MaskRules = {
    ...rules,
    layoutOf: (raw) => layoutFor({ mask: "aa-aa" }, raw),
    autoClear: true,
  };
  const left = (raw: string) => blurredField({ ...emptyField, raw }, letters).raw;

  expect([left("ab"), left("abcd")]).toEqual(["", "abcd"]);
});

test("an arrow key steps over the characters of the mask, and does nothing of its own beside a slot or before the first one", () => {
  const view = viewOfField(
    { ...emptyField, raw: "12", focused: true },
    { ...rules, layoutOf: (raw) => layoutFor({ mask: "(9) 9" }, raw) },
  );

  expect([arrowTarget(view, 4, false), arrowTarget(view, 2, false)]).toEqual([2, undefined]);
  expect(arrowTarget(view, 1, false)).toBeUndefined();
  expect([arrowTarget(view, 2, true), arrowTarget(view, 4, true)]).toEqual([4, undefined]);
});

type Inserted = {
  what: string;
  options: MaskFormatOptions;
  raw?: string;
  at: number;
  text: string;
  shows: string;
  caret: number | "nothing done";
};

const plusTwoDigits: MaskFormatOptions = { mask: "+91 (999) 999" };
const oneNinetyNine: MaskFormatOptions = { mask: ["+", "1", /\d/, /\d/, " ", /[a-z]/] };
const fraction: MaskFormatOptions = { mask: "1/2 9/9" };
const splitsHalves = (char: string) => (char === "½" ? "1/2" : char);
const doublesSharpS = (char: string) => (char === "ß" ? "SS" : char);
const longerFrom5 = (raw: string) => ({ mask: raw.length > 4 ? "(99) 9999" : "9999" });

const lowFrom1 = (raw: string) => (raw.startsWith("1") ? { tokens: { 9: /[0-5]/ } } : undefined);

const insertions: readonly Inserted[] = [
  {
    what: "the literals alone",
    options: oneNinetyNine,
    at: 0,
    text: "+1",
    shows: "+1__ _",
    caret: "nothing done",
  },
  {
    what: "an empty slot and digits",
    options: oneNinetyNine,
    at: 2,
    text: "_19",
    shows: "+11_ _",
    caret: 3,
  },
  {
    what: "digits and literals of a later part",
    options: plusTwoDigits,
    at: 1,
    text: " 11))",
    shows: "+11 (1__) ___",
    caret: 6,
  },
  {
    what: "a slot's digit and the literal behind it",
    options: fraction,
    at: 6,
    text: "/22.",
    shows: "1/2 2/_",
    caret: 6,
  },
  { what: "a digit and a space", options: fraction, at: 6, text: "1 ", shows: "1/2 1/_", caret: 6 },
  {
    what: "a literal's digit, a letter and two digits",
    options: fraction,
    at: 1,
    text: "1x22",
    shows: "1/2 2/2",
    caret: 7,
  },
  {
    what: "digits that a run of literals has too",
    options: { mask: "11-11-99" },
    at: 6,
    text: "111",
    shows: "11-11-1_",
    caret: 7,
  },
  {
    what: "digits behind the first slot",
    options: { mask: "1-9-1-9" },
    raw: "1",
    at: 5,
    text: "12",
    shows: "1-1-1-2",
    caret: 7,
  },
  {
    what: "text for slots that take anything",
    options: { ...fraction, tokens: { 9: /.*/ } },
    at: 0,
    text: " +b",
    shows: "1/2  /+",
    caret: 7,
  },
  {
    what: "a letter that becomes two, with room for one",
    options: { mask: "aa-99", transform: doublesSharpS },
    raw: "1",
    at: 1,
    text: "-ß",
    shows: "S_-1_",
    caret: 1,
  },
  {
    what: "a character that becomes three, one of them for no slot",
    options: { ...oneNinetyNine, transform: splitsHalves },
    at: 3,
    text: "122½",
    shows: "+122 _",
    caret: 5,
  },
  {
    what: "digits that ask for a longer mask",
    options: { mask: "9999", modify: longerFrom5 },
    raw: "1",
    at: 2,
    text: "191x1",
    shows: "(11) 911_",
    caret: 8,
  },
  {
    what: "literals of the mask behind a full value",
    options: { mask: "119911" },
    raw: "12",
    at: 4,
    text: "11",
    shows: "111211",
    caret: "nothing done",
  },
  {
    what: "the first literals of a full mask",
    options: { mask: "11-9-11" },
    raw: "1",
    at: 0,
    text: "11",
    shows: "11-1-11",
    caret: "nothing done",
  },
  {
    what: "literals, a digit and an empty slot",
    options: { mask: "(1)(1)99" },
    raw: "1",
    at: 3,
    text: ")1_(",
    shows: "(1)(1)11",
    caret: 7,
  },
  {
    what: "a literal and digits for a mask that the value changed",
    options: { mask: "99-99", modify: lowFrom1 },
    raw: "12",
    at: 7,
    text: "-.11",
    shows: "12-11",
    caret: 5,
  },
  {
    what: "empty slots and digits behind the value",
    options: { mask: "9999", modify: longerFrom5, transform: splitsHalves },
    raw: "12",
    at: 5,
    text: ".__½2",
    shows: "12__",
    caret: "nothing done",
  },
  {
    what: "digits around a literal of the slot character",
    options: { mask: "_9_9" },
    at: 3,
    text: "1_)1",
    shows: "_1_1",
    caret: 4,
  },
];

function shownAfter(options: MaskFormatOptions, raw: string, edit: MaskEdit) {
  const given: MaskRules = {
    ...rules,
    alwaysShowMask: true,
    transform: options.transform,
    layoutOf: (value) => layoutFor(options, value),
  };
  const field = { ...emptyField, focused: true, raw };
  const step = editedField(field, edit, edit.end, given);
  return [viewOfField(step?.field ?? field, given).display, step?.caret ?? "nothing done"];
}

for (const { what, options, raw = "", at, text, shows, caret } of insertions) {
  test(`${what}, "${text}" put in at ${at} of the mask, leave "${shows}"`, () => {
    const edit = { start: at, end: at, asks: { insert: text } };
    expect(shownAfter(options, raw, edit)).toEqual([shows, caret]);
  });
}

test("where a value changes its mask, text over a selection and an erased range follow the new one", () => {
  const cardLike = {
    mask: "99-99",
    modify: (raw: string) => (raw.length > 3 ? { mask: "99-9999" } : undefined),
  };
  const lowAfter1 = { mask: "99-99", modify: lowFrom1 };
  expect([
    shownAfter({ mask: "9999", modify: longerFrom5 }, "21", {
      start: 6,
      end: 7,
      asks: { insert: "21_x21" },
    }),
    shownAfter(cardLike, "12", { start: 2, end: 5, asks: "backward" }),
    shownAfter(lowAfter1, "1", { start: 0, end: 0, asks: { insert: "9" } }),
    shownAfter(lowAfter1, "1", { start: 0, end: 1, asks: { insert: "+9-" } }),
  ]).toEqual([
    ["(21) 212_", 8],
    ["12-__", 2],
    ["1_-__", "nothing done"],
    ["1_-__", "nothing done"],
  ]);
});

test("an erasing behind the value and a character behind a full mask do nothing", () => {
  const over = { start: 2, end: 2 };
  expect([
    shownAfter({ mask: "99-99" }, "1", { start: 1, end: 1, asks: "forward" }),
    shownAfter({ mask: "+1 99" }, "", { start: 0, end: 0, asks: "forward" }),
    shownAfter({ mask: "9?9" }, "12", { ...over, asks: { insert: "1" } }),
  ]).toEqual([
    ["1_-__", "nothing done"],
    ["+1 __", "nothing done"],
    ["12", "nothing done"],
  ]);
});

import { expect, test } from "vite-plus/test";
import { claimStep, inputLook, inputWiring, unheldInputWiring } from "#/src/input-states.ts";

test("an input whose app keeps its own ARIA is described by nothing of the wrapper", () => {
  const wiring = {
    required: false,
    marked: false,
    withAsterisk: undefined,
    labelIsDiv: false,
    message: "error",
    shown: { label: true, description: true },
  } as const;
  expect(inputWiring({ ...wiring, withAria: true }).describedBy).toEqual(["error", "description"]);
  expect(inputWiring({ ...wiring, withAria: false }).describedBy).toEqual([]);
});

test.each([
  { error: true, success: true, withErrorStyles: true, withSuccessStyles: true, look: "error" },
  { error: true, success: true, withErrorStyles: false, withSuccessStyles: true, look: "rest" },
  { error: false, success: true, withErrorStyles: true, withSuccessStyles: true, look: "success" },
  { error: false, success: true, withErrorStyles: true, withSuccessStyles: false, look: "rest" },
  { error: false, success: false, withErrorStyles: true, withSuccessStyles: true, look: "rest" },
])("an input with %o looks as it says", ({ look, ...props }) => {
  expect(inputLook(props)).toBe(look);
});

test("the holder of the field changes only as the first input joins or leaves", () => {
  expect(claimStep([], { joins: "a" })).toEqual({ alive: ["a"], holderChanged: true });
  expect(claimStep(["a"], { joins: "b" })).toEqual({ alive: ["a", "b"], holderChanged: false });
  expect(claimStep(["a", "b"], { leaves: "b" })).toEqual({ alive: ["a"], holderChanged: false });
  expect(claimStep(["a", "b"], { leaves: "a" })).toEqual({ alive: ["b"], holderChanged: true });
});

test("an input that holds no wrapper's field takes no asterisk, label or description from it", () => {
  expect(unheldInputWiring({ required: false, withAria: true })).toEqual({
    asterisk: false,
    required: false,
    ariaRequired: false,
    labelledBy: false,
    describedBy: [],
  });
});

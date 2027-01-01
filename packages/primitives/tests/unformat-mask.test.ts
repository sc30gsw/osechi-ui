import { expect, test } from "vite-plus/test";
import { unformatMask } from "#/src/index.ts";

test("unformatMask gives the characters in the slots and none of the literals", () => {
  expect(unformatMask("+1 (555) 12", { mask: "+1 (999) 999-9999" })).toBe("55512");
});

test("unformatMask reads a digit that the mask holds too as the literal, unless a character stands in its place", () => {
  const anything = { mask: "119911", tokens: { 9: /.*/ } };
  expect([
    unformatMask("1", { mask: "11-11-99" }),
    unformatMask("11-", anything),
    unformatMask("11D211", anything),
  ]).toEqual(["", "-", "D2"]);
});

test("unformatMask starts from the mask of an empty value", () => {
  const options = {
    mask: "9999",
    tokens: { 9: /.*/ },
    modify: (raw: string) => (raw.length > 4 ? { mask: "(99) 9999" } : undefined),
  };
  expect(unformatMask("(-bx1", options)).toBe("-b");
});

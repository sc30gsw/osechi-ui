import { expect, test } from "vite-plus/test";
import { covers, overlaps } from "#/src/property-overlap.ts";

test.each([
  ["margin", "margin-top", true],
  ["margin-inline", "margin-left", true],
  ["margin-top", "margin", false],
  ["margin", "padding-top", false],
  ["padding", "inset-top", false],
  ["margin", "scroll-margin-top", false],
  ["margin", "margin-trim", false],
  ["inset", "left", true],
  ["width", "inline-size", true],
])("%s sets everything %s sets: %j", (property, other, isCovered) => {
  expect(covers(property, other)).toBe(isCovered);
});

test.each([
  ["margin-left", "margin-inline-start", true],
  ["margin-inline-end", "margin-right", true],
  ["margin-left", "margin", true],
  ["left", "inset-inline-start", true],
  ["margin-left", "padding-inline-start", false],
  ["margin-left", "margin-right", false],
  ["margin-left", "margin-top", false],
  ["margin-top", "margin-left", false],
  ["margin-top", "margin-inline-start", false],
  ["margin-inline-start", "margin-top", false],
  ["margin-inline-start", "margin-inline-end", false],
  ["margin-inline", "margin-block", false],
  ["margin-trim", "margin-left", false],
])("%s and %s can set the same side: %j", (property, other, canMeet) => {
  expect(overlaps(property, other)).toBe(canMeet);
});

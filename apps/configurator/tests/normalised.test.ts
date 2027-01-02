import { expect, test } from "vite-plus/test";
import { generatedIdPrefix, normalised } from "#/tests/support/round-trip.ts";

const rule = (scope: string, slot: number, name = "col-width") =>
  `@property --sx-${name}-c${scope}-${slot}{syntax:"*"}<div class="sx-${name}-c${scope}-${slot}"></div>`;

test.each([
  ["a server scope", "310", "0"],
  ["a client scope", "cl-361", "cl-12"],
  ["a server scope with a length marker", "0A10", "0B11"],
])(
  "normalised names %s by where it first appears, so renders that differ only in it match",
  (_, one, other) => {
    expect(normalised(rule(one, 2))).toBe(normalised(rule(other, 2)));
  },
);

test("normalised keeps the variable and the slot of a container class, and tells two scopes apart", () => {
  expect(normalised(rule("310", 2))).not.toBe(normalised(rule("310", 3)));
  expect(normalised(rule("310", 2))).not.toBe(normalised(rule("310", 2, "col-order")));
  expect(normalised(`${rule("310", 2)}${rule("311", 2)}`)).not.toBe(
    normalised(`${rule("310", 2)}${rule("310", 2)}`),
  );
});

test("normalised names an anchor by where it first appears, and tells two anchors apart", () => {
  const pair = (target: number, panel: number) =>
    `<button style="anchor-name: --ui-anchor-${target}"></button><div style="position-anchor: --ui-anchor-${panel}"></div>`;
  expect(normalised(pair(72, 72))).toBe(normalised(pair(71, 71)));
  expect(normalised(pair(72, 72))).not.toBe(normalised(pair(72, 73)));
});

test("normalised names a generated name of a radio by where it first appears, keeps a given one, and tells two groups apart", () => {
  const radios = (one: string, other: string) =>
    `<input type="radio" name="${one}"><input type="radio" name="${other}">`;
  const onServer = (id: number) => `${generatedIdPrefix}${id}`;
  expect(normalised(radios(onServer(310), onServer(310)))).toBe(normalised(radios("cl-7", "cl-7")));
  expect(normalised(radios(onServer(310), onServer(310)))).not.toBe(
    normalised(radios(onServer(310), onServer(311))),
  );
  expect(normalised(radios("city", "city"))).not.toBe(normalised(radios("town", "town")));
});

test("normalised names the mask of an element with the id it points to, and tells two masks apart", () => {
  const masked = (id: string, named: string) =>
    `<mask id="${id}"></mask><rect mask="url(#${named})"></rect>`;
  expect(normalised(masked("310", "310"))).toBe(normalised(masked("cl-7", "cl-7")));
  expect(normalised(masked("310", "310"))).not.toBe(normalised(masked("310", "311")));
});

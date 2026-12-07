import { expect, test } from "vite-plus/test";
import { modAttributes } from "#/src/box-mod.ts";

test("no mod writes no attribute", () => {
  expect(modAttributes(undefined)).toStrictEqual({});
  expect(modAttributes("")).toStrictEqual({});
  expect(modAttributes([])).toStrictEqual({});
});

test("a key without the data- prefix gets it, and a key with it keeps one", () => {
  expect(modAttributes({ test: true, "data-test-2": true })).toStrictEqual({
    "data-test": true,
    "data-test-2": true,
  });
});

test("a record drops undefined, null, the empty string and false, and keeps every other value", () => {
  expect(
    modAttributes({
      "data-test": true,
      "data-test-2": "test",
      "data-test-3": undefined,
      "data-test-4": null,
      "data-test-5": "",
      "data-test-6": false,
      "data-test-7": 0,
    }),
  ).toStrictEqual({ "data-test": true, "data-test-2": "test", "data-test-7": 0 });
});

test("in a list a later value wins, and a later falsy value leaves the earlier one", () => {
  expect(
    modAttributes([
      { "data-test": true, "data-test-2": "test", "data-test-3": null },
      { "data-test": false, "data-test-2": "test-2", "data-test-3": undefined },
    ]),
  ).toStrictEqual({ "data-test": true, "data-test-2": "test-2" });
});

test("lists nest to any depth", () => {
  expect(modAttributes([[{ "data-test": true }]])).toStrictEqual({ "data-test": true });
  expect(
    modAttributes([
      "test",
      { "data-test-2": "test-2" },
      [[[[[[{ "data-test-2": false, "data-test-3": null }]]]]]],
    ]),
  ).toStrictEqual({ "data-test": true, "data-test-2": "test-2" });
});

test("a string names one attribute that is present", () => {
  expect(modAttributes("test")).toStrictEqual({ "data-test": true });
  expect(modAttributes("data-test")).toStrictEqual({ "data-test": true });
  expect(modAttributes(["test", { variant: "test" }])).toStrictEqual({
    "data-test": true,
    "data-variant": "test",
  });
});

test("a camelCase key becomes kebab-case, with or without the data- prefix", () => {
  expect(modAttributes({ someValue: true })).toStrictEqual({ "data-some-value": true });
  expect(modAttributes("someValue")).toStrictEqual({ "data-some-value": true });
  expect(modAttributes({ myCustomProp: "test" })).toStrictEqual({
    "data-my-custom-prop": "test",
  });
  expect(modAttributes({ "data-SomeValue": true })).toStrictEqual({ "data-some-value": true });
  expect(modAttributes("data-someValue")).toStrictEqual({ "data-some-value": true });
  expect(
    modAttributes({
      "data-test": true,
      someValue: "value",
      "data-anotherValue": true,
      regularKey: false,
    }),
  ).toStrictEqual({
    "data-test": true,
    "data-some-value": "value",
    "data-another-value": true,
  });
});

import { expect, test } from "vite-plus/test";
import { boxAttributes, isAttributeName, modAttributes } from "#/src/box-mod.ts";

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

test("variant writes data-variant, and size writes data-size unless it reads as a number or a length", () => {
  expect(boxAttributes({ variant: "test", size: "xs" }, [])).toStrictEqual({
    "data-variant": "test",
    "data-size": "xs",
  });
  for (const size of [
    5,
    0,
    "5",
    "-1.5",
    ".5em",
    "5rem",
    "50%",
    "1px 2px",
    "calc(1px + 2px)",
    "calc(1px*2)",
    "var(--size)",
  ]) {
    expect(boxAttributes({ size }, []), `size ${JSON.stringify(size)}`).toStrictEqual({});
  }
  for (const size of ["__test-size", "compact-sm", "5xl", "x5px", "."]) {
    expect(boxAttributes({ size }, []), `size ${size}`).toStrictEqual({ "data-size": size });
  }
});

test("a size that holds a space and is not blank reads as a number, and one split by other whitespace reads as one only when each value does", () => {
  for (const size of [" md", "md ", "a b"]) {
    expect(boxAttributes({ size }, []), `size ${JSON.stringify(size)}`).toStrictEqual({});
  }
  for (const size of ["a\tb", "a\nb", "5\ta", "   "]) {
    expect(boxAttributes({ size }, []), `size ${JSON.stringify(size)}`).toStrictEqual({
      "data-size": size,
    });
  }
  expect(boxAttributes({ size: "\t5\t\t6px\t" }, [])).toStrictEqual({});
});

test("mod writes over variant and size", () => {
  expect(
    boxAttributes({ variant: "given", size: "xs", mod: [{ variant: "from-mod" }, "size"] }, []),
  ).toStrictEqual({ "data-variant": "from-mod", "data-size": true });
});

test("a component's mod writes over variant and size, and the consumer's mod over it, an absent value of the component's included", () => {
  expect(
    boxAttributes({ variant: "given", mod: ["grow", { strategy: "grid" }] }, [
      { variant: "own", grow: undefined, strategy: "block", fluid: "true" },
    ]),
  ).toStrictEqual({
    "data-variant": "own",
    "data-grow": true,
    "data-strategy": "grid",
    "data-fluid": "true",
  });
});

test("a value outside the types writes nothing and throws nothing, as a caller without types can give", () => {
  for (const mod of [null, 0, 1, true, false, () => "test"]) {
    expect(boxAttributes({ mod }, []), `mod ${String(mod)}`).toStrictEqual({});
  }
  expect(boxAttributes({ mod: [null, { test: { nested: true } }] }, [])).toStrictEqual({});
  expect(boxAttributes({ variant: 1, size: { base: "xs" } }, [])).toStrictEqual({});
});

test("a key that is not an attribute name writes nothing, and the other keys of its mod are written", () => {
  for (const key of [
    "active selected",
    "a\tb",
    'a"b',
    "a'b",
    "a<b",
    "a>b",
    "a/b",
    "a=b",
    "a\u0000b",
    "a\u007fb",
    "a\u0085b",
    "a﷐b",
    "data-",
  ]) {
    expect(modAttributes(key), `mod ${JSON.stringify(key)}`).toStrictEqual({});
    expect(modAttributes({ [key]: "x", kept: "y" }), `key ${JSON.stringify(key)}`).toStrictEqual({
      "data-kept": "y",
    });
  }
  expect(modAttributes({ "": "x" })).toStrictEqual({});
  expect(modAttributes(["active selected", "selected"])).toStrictEqual({ "data-selected": true });
  expect(modAttributes({ "a@b": 1, café: 2, "a b": 3 })).toStrictEqual({
    "data-a@b": 1,
    "data-café": 2,
    "data-a b": 3,
  });
});

test("an attribute name is not empty and holds no space, control character, noncharacter or one of \"'<>/=", () => {
  for (const name of [
    "",
    " ",
    "a b",
    "a\tb",
    'a"b',
    "a'b",
    "a<b",
    "a>b",
    "a/b",
    "a=b",
    "a\u0000b",
    "a﷐b",
  ]) {
    expect(isAttributeName(name), `name ${JSON.stringify(name)}`).toBe(false);
  }
  for (const name of ["a", "data-a", "aria-label", "a@b", "café", "a:b", "a b"]) {
    expect(isAttributeName(name), `name ${JSON.stringify(name)}`).toBe(true);
  }
});

test("an empty variant writes data-variant as the empty string, and a variant that is not a string writes none", () => {
  expect(boxAttributes({ variant: "" }, [])).toStrictEqual({ "data-variant": "" });
  expect(boxAttributes({ variant: 5 }, [])).toStrictEqual({});
});

test("one character that HTML does not allow, at either end, makes a name no attribute", () => {
  for (const name of ["=a", "a=", " a", "a>"]) expect(isAttributeName(name)).toBe(false);
  expect(isAttributeName("a")).toBe(true);
});

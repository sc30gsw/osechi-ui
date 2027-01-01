import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import type * as Access from "#/src/access.ts";
import type * as Headings from "#/src/headings.ts";
import type * as NamedSize from "#/src/named-size.ts";
import type * as PartAttributes from "#/src/part-attributes.ts";
import type * as RendersSomething from "#/src/renders-something.ts";
import type * as StaticClasses from "#/src/static-classes.ts";
import { dist } from "#/tests/built-library.ts";
import { renderUnderTheme } from "#/tests/fixture-markup.ts";
import { partElementOf, valuesOf } from "#/tests/markup.ts";

const { access } = (await import(join(dist, "access.js"))) as typeof Access;
const { headingLevels, headingOf, isHeading } = (await import(
  join(dist, "headings.js")
)) as typeof Headings;
const { isNamedSize } = (await import(join(dist, "named-size.js"))) as typeof NamedSize;
const { ariaName, givenAttributes, givenToAComponent, givenUnder } = (await import(
  join(dist, "part-attributes.js")
)) as typeof PartAttributes;
const { given, rendersSomething } = (await import(
  join(dist, "renders-something.js")
)) as typeof RendersSomething;
const { staticClassesOf } = (await import(join(dist, "static-classes.js"))) as typeof StaticClasses;

test("access reads a function and gives any other value as it is", () => {
  expect(access(() => 5)).toBe(5);
  expect(access(5)).toBe(5);
});

test("the headings are h1 to h6, and nothing else is one", () => {
  expect(headingLevels).toEqual(["h1", "h2", "h3", "h4", "h5", "h6"]);
  expect(headingOf(3)).toBe("h3");
  expect(["h1", "h6", "h7", "H1", 1, undefined].map(isHeading)).toEqual([
    true,
    true,
    false,
    false,
    false,
    false,
  ]);
});

test("the named sizes are xs to xl, and nothing else is one", () => {
  expect(["xs", "sm", "md", "lg", "xl"].every(isNamedSize)).toBe(true);
  expect(["", "2xl", "10px", 10, undefined].some(isNamedSize)).toBe(false);
});

test.each([undefined, null, false, true, "", [], [undefined, [null, ""]]])(
  "%j renders nothing",
  (resolved) => {
    expect(rendersSomething(resolved)).toBe(false);
  },
);

test.each([0, "a", " ", {}, [undefined, "a"], [[0]]])("%j renders something", (resolved) => {
  expect(rendersSomething(resolved)).toBe(true);
});

test("a prop is given when it is true or renders something", () => {
  expect([true, "a", 0].every(given)).toBe(true);
  expect([false, undefined, null, ""].some(given)).toBe(false);
});

test("the stable classes name the component and the part, after the prefix the provider sets, beside the library's own mark when that prefix is not the library's", () => {
  const names = [
    ["Button", "root"],
    ["Input", "wrapper"],
  ] as const;

  expect(staticClassesOf({ prefix: "osechi", shown: true }, names)).toBe(
    "osechi-Button-root osechi-Input-wrapper",
  );
  expect(staticClassesOf({ prefix: "app", shown: true }, names)).toBe(
    "osechi-part app-Button-root app-Input-wrapper",
  );
  expect(staticClassesOf({ prefix: "app", shown: false }, names)).toBe("osechi-part");
});

test("an aria attribute is named in lowercase, and any other name stays as it is", () => {
  expect(ariaName("ARIA-LabelledBy")).toBe("aria-labelledby");
  expect(ariaName("data-aria-Label")).toBe("data-aria-Label");
  expect(ariaName("viewBox")).toBe("viewBox");
});

test("the attributes given to a part leave out handlers, refs, properties, refused names and what is not written, and write a boolean aria value as text", () => {
  const attributes = Object({
    root: {
      "ARIA-Busy": true,
      "aria-level": 2,
      "data-aria-x": true,
      hidden: false,
      title: "Given",
      tabindex: 0,
      onClick: () => undefined,
      onclick: "go()",
      "data-onTop": "yes",
      ref: "root",
      "prop:value": "a",
      "data-prop:": "kept",
      innerHTML: "<b></b>",
      "a b": "no name",
      lang: undefined,
      dir: null,
      role: "refused",
    },
  });

  expect(givenAttributes({ attributes }, "root", (key) => key === "role")).toEqual({
    "aria-busy": "true",
    "aria-level": 2,
    "data-aria-x": true,
    hidden: false,
    title: "Given",
    tabindex: 0,
    onclick: "go()",
    "data-onTop": "yes",
    "data-prop:": "kept",
  });
  expect(givenAttributes({ attributes }, "label", () => false)).toEqual({});
  expect(givenAttributes({}, "root", () => false)).toEqual({});
});

test("the value given under an attribute's name is the last one written in any case, a boolean aria value as text", () => {
  expect(givenUnder({ "aria-label": "a", "ARIA-Label": "b" }, "aria-label")).toBe("b");
  expect(givenUnder({ "aria-label": "a", "ARIA-Label": undefined }, "aria-label")).toBe("a");
  expect(givenUnder({ "aria-busy": false }, "aria-busy")).toBe("false");
  expect(givenUnder({ title: "a" }, "aria-busy")).toBeUndefined();
  expect(givenUnder(undefined, "aria-busy")).toBeUndefined();
});

test("the attributes of a part that is a component are its props, but for the ones it reads itself, which it writes as attributes of its root", () => {
  expect(givenToAComponent({ title: "a" })).toEqual({ title: "a" });
  expect(givenToAComponent({ title: "a", size: 2 })).toEqual({
    title: "a",
    wrappedTheme: { rootAttributes: { size: 2 } },
  });
});

const themeOf = (name: string, entry: object) => ({ components: { [name]: entry } });

test("the wrapperProps in a theme's defaultProps for Input reach the outermost element of a TextInput, and the TextInput's own win", () => {
  const theme = themeOf("Input", { defaultProps: { wrapperProps: { title: "Theme" } } });
  const titled = (props: Record<string, unknown>) =>
    valuesOf(
      partElementOf(renderUnderTheme("TextInput", theme, props), "osechi-TextInput-root"),
      "title",
    );

  expect(titled({})).toEqual(["Theme"]);
  expect(titled({ wrapperProps: { title: "Mine" } })).toEqual(["Mine"]);
});

test("the styles that a theme gives the parts of a TextInput reach them through the component it wraps", () => {
  const theme = themeOf("TextInput", { styles: { label: { color: "red" } } });
  const html = renderUnderTheme("TextInput", theme, { label: "Name" });

  expect(valuesOf(partElementOf(html, "osechi-TextInput-label"), "style")).toEqual([
    expect.stringMatching(/;color:red$/),
  ]);
});

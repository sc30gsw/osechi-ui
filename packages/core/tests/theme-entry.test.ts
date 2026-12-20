import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import * as fc from "fast-check";
import type * as CreateTheme from "#/src/create-theme.ts";
import type * as ThemeEntryModule from "#/src/theme-entry.ts";
import type { ButtonProps } from "#/src/index.ts";
import { dist } from "#/tests/built-library.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { themeEntryOf } = (await import(join(dist, "theme-entry.js"))) as typeof ThemeEntryModule;

test("a theme's entry for a component gives its defaultProps, classes, styles and vars as given", () => {
  const button: CreateTheme.ThemeComponent<ButtonProps> = {
    defaultProps: { variant: "light" },
    classes: (_theme, props) => ({ root: props.variant }),
    styles: { root: { color: "red" } },
    vars: () => ({ root: { "--x": "1" } }),
  };
  const theme: CreateTheme.OsechiTheme = Object({
    components: { Probe: button, Other: { defaultProps: { inline: true } } },
  });

  expect(themeEntryOf(theme, "Probe")).toStrictEqual({
    defaultProps: { variant: "light" },
    classes: button.classes,
    styles: button.styles,
    vars: button.vars,
  });
  expect(themeEntryOf(theme, "Other").defaultProps).toStrictEqual({ inline: true });
  expect(themeEntryOf(theme, "Missing")).toStrictEqual({ defaultProps: {} });
});

test("a default given undefined or null, or under an own __proto__ key, is none, and no prototype changes", () => {
  const defaultProps: unknown = JSON.parse(
    '{"__proto__": {"polluted": "yes"}, "variant": "light", "size": null}',
  );
  const entry = themeEntryOf(
    Object({
      components: { Probe: { defaultProps: { ...Object(defaultProps), color: undefined } } },
    }),
    "Probe",
  );

  expect(Object.keys(entry.defaultProps)).toStrictEqual(["variant"]);
  expect(Object.getPrototypeOf(entry.defaultProps)).toBe(Object.prototype);
  expect(Reflect.get({}, "polluted")).toBeUndefined();
});

test("components, an entry or defaultProps that is not a record gives no entry, and a name the prototype holds is none", () => {
  for (const components of [undefined, null, "Probe", 5, ["Probe"], () => ({})]) {
    expect(themeEntryOf(Object({ components }), "Probe")).toStrictEqual({ defaultProps: {} });
  }
  for (const entry of [null, "x", 5, [{ defaultProps: {} }]]) {
    expect(themeEntryOf(Object({ components: { Probe: entry } }), "Probe")).toStrictEqual({
      defaultProps: {},
    });
  }
  expect(
    themeEntryOf(Object({ components: { Probe: { defaultProps: ["light"] } } }), "Probe")
      .defaultProps,
  ).toStrictEqual({});
  for (const name of ["toString", "constructor", "__proto__", "hasOwnProperty"]) {
    expect(themeEntryOf({ components: {} }, name)).toStrictEqual({ defaultProps: {} });
  }
});

test("for any theme and any name, the entry never throws and its defaults hold no undefined or null", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.anything(), fc.string(), (components, name) => {
      const { defaultProps } = themeEntryOf(Object({ components }), name);
      expect(
        Object.values(defaultProps).filter((value) => value === undefined || value === null),
      ).toStrictEqual([]);
    }),
  );
});

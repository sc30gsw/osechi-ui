import { createComponent, type JSX, renderToString } from "@solidjs/web";
import fc from "fast-check";
import { expect, test } from "vite-plus/test";
import type { ButtonProps, SolixTheme } from "#/src/index.ts";
import { library } from "#/tests/built-library.ts";
import { elementCarrying, valuesOf } from "#/tests/markup.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { Button, SolixProvider } = library;

function under(themes: readonly unknown[], children: () => JSX.Element): string {
  return renderToString(() =>
    themes.reduceRight<() => JSX.Element>(
      (inner, theme) => () =>
        createComponent(SolixProvider, {
          theme: Object(theme),
          get children() {
            return inner();
          },
        }),
      children,
    )(),
  );
}

function variantOf(html: string): (string | true)[] {
  return valuesOf(elementCarrying(html, "solix-Button-root"), "data-variant");
}

function themeOf(name: string, entry: unknown): SolixTheme {
  return Object({ components: { [name]: entry } });
}

const light = themeOf("Button", { defaultProps: { variant: "light" } });

test("a prop's value comes from the consumer, then withProps, then the theme's defaultProps, then the component's own default, each filling what the one above leaves undefined, null or unset", () => {
  const Outline = Button.withProps({ variant: "outline" });
  const cases: [themes: SolixTheme[], render: () => JSX.Element, variant: string][] = [
    [[], () => createComponent(Button, {}), "filled"],
    [[light], () => createComponent(Button, {}), "light"],
    [[light], () => createComponent(Button, { variant: undefined }), "light"],
    [[light], () => createComponent(Outline, {}), "outline"],
    [[light], () => createComponent(Outline, { variant: "subtle" }), "subtle"],
    [[light], () => createComponent(Outline, { variant: undefined }), "outline"],
    [[light], () => createComponent(Outline, Object({ variant: null })), "outline"],
    [[light], () => createComponent(Button.withProps(Object({ variant: null })), {}), "light"],
  ];

  for (const [themes, render, variant] of cases) {
    expect(variantOf(under(themes, render)), variant).toEqual([variant]);
  }
});

test("an inner provider's entry for a component replaces the outer provider's entry, and an inner theme without one keeps it", () => {
  const outer = themeOf("Button", { defaultProps: { variant: "light", "data-outer": "kept" } });
  const replaced = elementCarrying(
    under([outer, themeOf("Button", { defaultProps: { variant: "outline" } })], () =>
      createComponent(Button, {}),
    ),
    "solix-Button-root",
  );
  const kept = elementCarrying(
    under([outer, themeOf("Center", { defaultProps: { inline: true } })], () =>
      createComponent(Button, {}),
    ),
    "solix-Button-root",
  );

  expect(valuesOf(replaced, "data-variant")).toEqual(["outline"]);
  expect(valuesOf(replaced, "data-outer")).toEqual([]);
  expect(valuesOf(kept, "data-variant")).toEqual(["light"]);
  expect(valuesOf(kept, "data-outer")).toEqual(["kept"]);
});

test("a components value, an entry or one of its keys that is not a record writes nothing and throws nothing", async (context) => {
  const plain = under([{}], () => createComponent(Button, { children: "Save" }));
  const notARecord = fc.oneof(
    fc.constantFrom(undefined, null, 0, 5, "", "light", true, []),
    fc.func(fc.constant(undefined)),
  );
  await assertProperty(
    context,
    fc.property(
      fc.oneof(
        notARecord.map((components) => ({ components })),
        notARecord.map((entry) => themeOf("Button", entry)),
        fc
          .record({ defaultProps: notARecord, classes: notARecord, styles: notARecord })
          .map((entry) => themeOf("Button", entry)),
      ),
      (theme) => {
        expect(under([theme], () => createComponent(Button, { children: "Save" }))).toBe(plain);
      },
    ),
  );
});

test("withProps and a theme's defaultProps give a wrapped function component no key they give undefined or null, and change no prototype under an own __proto__ key", () => {
  const seen: string[][] = [];
  const Probe = (props: object) => {
    seen.push(Object.keys(props));
    return "probe";
  };
  const fixed: unknown = JSON.parse('{"__proto__": {"polluted": "yes"}, "data-null": null}');
  const Fixed = Button.withProps({ ...Object(fixed), "data-unset": undefined });
  under([themeOf("Button", { defaultProps: { "data-theme-unset": undefined } })], () =>
    createComponent(Fixed, Object({ component: Probe })),
  );

  expect(seen).not.toEqual([]);
  expect(seen.flat().filter((key) => /unset|null|__proto__/.test(key))).toEqual([]);
  expect(Reflect.get({}, "polluted")).toBeUndefined();
});

test("a classes function given through withProps runs as often as the same function given to the component", () => {
  const counted = () => {
    let calls = 0;
    const classes: ButtonProps["classes"] = () => {
      calls += 1;
      return { root: "counted" };
    };
    return { classes, calls: () => calls };
  };
  const direct = counted();
  const fixed = counted();
  under([], () =>
    createComponent(Button, Object({ component: library.Box, classes: direct.classes })),
  );
  under([], () =>
    createComponent(
      Button.withProps({ classes: fixed.classes }),
      Object({ component: library.Box }),
    ),
  );

  expect(fixed.calls()).toBe(direct.calls());
  expect(direct.calls()).toBeGreaterThan(0);
});

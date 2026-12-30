import { join } from "node:path";
import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as PartProps from "#/src/part-props.ts";
import type * as Parts from "#/src/parts.ts";
import type * as PartSources from "#/src/part-sources.ts";
import { dist, library } from "#/tests/built-library.ts";

const { createParts } = (await import(join(dist, "parts.js"))) as typeof Parts;
const { stylesApiPropKeys } = (await import(join(dist, "part-props.js"))) as typeof PartProps;
const { compiledClass } = (await import(join(dist, "part-sources.js"))) as typeof PartSources;

const given = {
  classes: { root: "mine" },
  styles: { root: { color: "red" } },
  vars: () => ({ root: { "--mine": "1px" } }),
  unstyled: true,
  attributes: { root: { "data-mine": "yes", title: "mine" } },
  mod: { mine: true },
  variant: "filled",
  size: "md",
};

test("Box hands classes, styles, unstyled and attributes on to the component it is given, writes mod, variant and size as data attributes, and hands on none of these and no vars", () => {
  let received: Record<string, unknown> = {};
  const Probe = (props: object) => {
    received = Object.fromEntries(Object.entries(props));
    return undefined;
  };
  renderToString(() => createComponent(library.Box, Object({ ...given, component: Probe })));

  expect(stylesApiPropKeys.toSorted()).toEqual(Object.keys(given).toSorted());
  expect(
    Object.keys(received)
      .filter((name) => Object.hasOwn(given, name))
      .toSorted(),
  ).toEqual(["attributes", "classes", "styles", "unstyled"]);
  expect(received).toMatchObject({
    classes: { root: "mine" },
    styles: { root: { color: "red", "--mine": "1px" } },
    unstyled: true,
    attributes: given.attributes,
    "data-mine": expect.anything(),
    "data-variant": "filled",
    "data-size": "md",
  });
  expect(received).not.toHaveProperty("title");
});

test("Box gives the component it is given an aria prop as it was written", () => {
  let received: unknown;
  const Probe = (handedOn: { readonly "aria-busy"?: unknown }) => {
    received = handedOn["aria-busy"];
    return undefined;
  };
  renderToString(() =>
    createComponent(library.Box, Object({ "aria-busy": true, component: Probe })),
  );

  expect(received).toBe(true);
});

test.each([
  [{ styles: { root: { color: "red" } } }, { root: { color: "red" } }],
  [{ vars: () => ({ root: { "--mine": "1px" } }) }, { root: { "--mine": "1px" } }],
  [{ classes: { root: "mine" } }, undefined],
])("Box given %o hands on the styles %o", (props, styles) => {
  let received: unknown;
  const Probe = (handedOn: { readonly styles?: unknown }) => {
    received = handedOn.styles;
    return undefined;
  };
  renderToString(() => createComponent(library.Box, Object({ ...props, component: Probe })));

  expect(received).toEqual(styles);
});

test("createParts refuses a fallback beside a part that it forwards to another component", () => {
  const made = (options: object) => () =>
    renderToString(() => {
      createParts("TextInput", { root: { $$css: true } }, {}, Object(options));
      return undefined;
    });

  expect(made({ forwards: "input", fallback: { "aria-label": () => "a" } })).toThrow(
    "TextInput: a part that is forwarded to another component takes no fallback; that component writes its own attributes.",
  );
  expect(made({ forwards: "input" })).not.toThrow();
});

type MadeParts = {
  readonly root: Readonly<Record<string, unknown>>;
  readonly part: (name: string) => Readonly<Record<string, unknown>>;
};

function partsWith(props: object, options: object, read: (parts: MadeParts) => void) {
  const compiled = { root: { $$css: true }, input: { $$css: true }, label: { $$css: true } };
  let checked = false;
  renderToString(() => {
    read(createParts("TextInput", compiled, props, Object(options)) as unknown as MadeParts);
    checked = true;
    return undefined;
  });
  expect(checked).toBe(true);
}

test("the control alone takes the fallback", () => {
  partsWith({}, { control: "input", fallback: { "aria-label": () => "a" } }, ({ root, part }) => {
    expect(part("input")["aria-label"]).toBe("a");
    expect(part("label")["aria-label"]).toBeUndefined();
    expect(root["aria-label"]).toBeUndefined();
  });
});

test("the forwarded part alone is handed on without a look", () => {
  partsWith({ title: "mine" }, { forwards: "input" }, ({ part }) => {
    expect(part("input")).toMatchObject({ title: "mine" });
    expect(part("input")["class"]).toBeUndefined();
    expect(part("label")["title"]).toBeUndefined();
    expect(part("label")["class"]).toBeDefined();
  });
});

test("attributes reach a key that the component owns on every part but the control", () => {
  const given = { attributes: { input: { type: "given" }, label: { type: "given" } } };
  const options = {
    control: "input",
    own: { type: "radio" },
    owns: (key: PropertyKey) => key === "type",
  };
  partsWith(given, options, ({ part }) => {
    expect(part("input")["type"]).toBe("radio");
    expect(part("label")["type"]).toBe("given");
  });
});

test("a prop of the consumer takes the place of a carried attribute in another case on the control alone", () => {
  const options = {
    control: "input",
    carried: {
      component: "Outer",
      from: { attributes: { box: { tabIndex: 1 } } },
      parts: { input: "box", label: "box" },
      theme: () => ({}),
      passesUnstyled: false,
    },
  };
  partsWith({ tabindex: undefined, title: "mine" }, options, ({ part }) => {
    expect(part("input")["tabIndex"]).toBe(1);
  });
  partsWith({ tabindex: 2 }, options, ({ part }) => {
    expect(part("input")).toMatchObject({ tabindex: 2 });
    expect(Object.keys(part("input"))).not.toContain("tabIndex");
    expect(part("label")["tabIndex"]).toBe(1);
  });
});

test("a data attribute that a component writes stays under a prop of its name that is undefined", () => {
  partsWith({ mod: { active: true }, "data-active": undefined }, {}, ({ root }) => {
    expect(root["data-active"]).toBe(true);
  });
  partsWith({ mod: { active: true }, "data-active": "mine" }, {}, ({ root }) => {
    expect(root["data-active"]).toBe("mine");
  });
});

test("compiledClass joins the classes of a compiled style, and leaves out the compiler's mark, as true or as a source position, and a property that is unset", () => {
  expect(compiledClass({ $$css: true, color: "red", width: null, height: "tall" })).toBe(
    "red tall",
  );
  expect(compiledClass({ $$css: "Button.tsx:4", color: "red" })).toBe("red");
  expect(compiledClass({ $$css: true })).toBe("");
});

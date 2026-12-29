import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { elementOf } from "#/src/element.ts";
import { canBeUnset, kindOf } from "#/src/kind-of.ts";
import { codeOf, printElement } from "#/src/print-element.ts";
import type { ConfiguratorInput, PropSpec, Token, Value } from "#/src/spec.ts";
import { valuesOf } from "#/tests/support/values.ts";
import { descendants, parseText, ts } from "../../../scripts/syntax.ts";
import { specsOfEachComponent } from "../../../scripts/story-controls.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const specs = specsOfEachComponent();
const components = Object.keys(specs);
const from = "@osechi/core";

function inputOf(name: string): ConfiguratorInput {
  return { component: () => undefined, name, from, props: specs[name] ?? [], initial: {} };
}

type Read = { readonly attributes: Record<string, unknown>; readonly children?: string };

const keywordValues = new Map<ts.SyntaxKind, unknown>([
  [ts.SyntaxKind.TrueKeyword, true],
  [ts.SyntaxKind.FalseKeyword, false],
  [ts.SyntaxKind.NullKeyword, null],
]);

function valueOf(node: ts.Node): unknown {
  if (ts.isStringLiteral(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);
  if (keywordValues.has(node.kind)) return keywordValues.get(node.kind);
  if (ts.isArrayLiteralExpression(node)) return node.elements.map(valueOf);
  if (ts.isObjectLiteralExpression(node)) return objectOf(node);
  return wrappedValueOf(node);
}

function wrappedValueOf(node: ts.Node): unknown {
  if (ts.isJsxExpression(node) && node.expression !== undefined) return valueOf(node.expression);
  if (ts.isParenthesizedExpression(node)) return valueOf(node.expression);
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken) {
    return -Number(valueOf(node.operand));
  }
  throw new Error(`The test cannot read ${node.getText()} as a literal.`);
}

function keyOf(name: ts.PropertyName): string {
  if (ts.isStringLiteral(name)) return name.text;
  return String(ts.isComputedPropertyName(name) ? valueOf(name.expression) : name.getText());
}

function objectOf(node: ts.ObjectLiteralExpression): Record<string, unknown> {
  const read: Record<string, unknown> = {};
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) throw new Error(`unread ${property.getText()}`);
    Object.defineProperty(read, keyOf(property.name), {
      value: valueOf(property.initializer),
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return read;
}

function jsxText(raw: string): string {
  return raw
    .split(/\r?\n/)
    .map((line, at, lines) => {
      const start = at === 0 ? line : line.trimStart();
      return at === lines.length - 1 ? start : start.trimEnd();
    })
    .filter((line) => line.length > 0)
    .join(" ");
}

function readBack(code: string): Read {
  const source = parseText(code, ".tsx");
  const nodes = descendants(source);
  const opening = nodes.find(
    (node) => ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node),
  );
  if (opening === undefined || !("attributes" in opening)) throw new Error(`No element in ${code}`);
  const attributes: Record<string, unknown> = {};
  for (const attribute of opening.attributes.properties) {
    if (!ts.isJsxAttribute(attribute)) throw new Error(`unread ${attribute.getText()}`);
    attributes[attribute.name.getText()] =
      attribute.initializer === undefined ? true : valueOf(attribute.initializer);
  }
  const element = ts.isJsxOpeningElement(opening) ? opening.parent : undefined;
  const children =
    element !== undefined && ts.isJsxElement(element)
      ? element.children
          .map((child) => (ts.isJsxText(child) ? jsxText(child.text) : String(valueOf(child))))
          .join("")
      : "";
  return { attributes, ...(children.length > 0 ? { children } : {}) };
}

test("every printed element reads back, through the TypeScript parser, as exactly the props it was printed from and its text, for generated values of every control of every component", async (context) => {
  const generated = fc.constantFrom(...components).chain((name) =>
    fc.record({
      name: fc.constant(name),
      values: valuesOf(specs[name] ?? [], fc.string({ maxLength: 40 })),
      children: fc.option(fc.string({ maxLength: 30 }), { nil: undefined }),
    }),
  );
  await assertProperty(
    context,
    fc.property(generated, ({ name, values, children }) => {
      const element = elementOf(inputOf(name), { ...values, children });
      const read = readBack(codeOf(printElement(element)));
      expect(read.attributes).toEqual(Object.fromEntries(element.props));
      expect(read.children).toBe(element.children);
    }),
    { numRuns: 300 },
  );
});

type Span = { kind: Token["kind"]; end: number };

const tagKinds = new Set([
  ts.SyntaxKind.JsxOpeningElement,
  ts.SyntaxKind.JsxSelfClosingElement,
  ts.SyntaxKind.JsxClosingElement,
]);

function markedOf(node: ts.Node): { node: ts.Node; kind: Token["kind"] } | undefined {
  if (ts.isJsxAttribute(node)) return { node: node.name, kind: "attribute" };
  if (tagKinds.has(node.kind) && "tagName" in node) {
    return { node: node.tagName as ts.Node, kind: "tag" };
  }
  if (ts.isStringLiteral(node)) return { node, kind: "string" };
  if (ts.isNumericLiteral(node)) return { node, kind: "number" };
  if (keywordValues.has(node.kind)) return { node, kind: "keyword" };
  return undefined;
}

function spansOf(node: ts.Node, source: ts.SourceFile): [number, Span][] {
  const marked = markedOf(node);
  if (marked !== undefined) {
    return [[marked.node.getStart(source), { kind: marked.kind, end: marked.node.getEnd() }]];
  }
  if (!ts.isJsxText(node) || node.text.trim().length === 0) return [];
  const text = node.text.trim();
  const at = node.getEnd() - node.text.length + node.text.indexOf(text);
  return [[at, { kind: "text", end: at + text.length }]];
}

function kindsOf(code: string) {
  const source = parseText(code, ".tsx");
  return new Map(descendants(source).flatMap((node) => spansOf(node, source)));
}

const classified = new Set<Token["kind"]>(["attribute", "tag", "string", "number", "keyword"]);
const statementKeywords = new Set(["import", "from", "export", "function", "return"]);

test("the code's tokens join into its text, and each attribute, tag, string, number, keyword literal and text the TypeScript parser finds is one token of that kind, for generated values of every component", async (context) => {
  const generated = fc
    .constantFrom(...components)
    .chain((name) => fc.record({ name: fc.constant(name), values: valuesOf(specs[name] ?? []) }));
  await assertProperty(
    context,
    fc.property(generated, fc.option(fc.string({ maxLength: 20 })), ({ name, values }, text) => {
      const tokens = printElement(
        elementOf(inputOf(name), { ...values, children: text ?? undefined }),
      );
      const code = codeOf(tokens);
      const spans = kindsOf(code);
      let at = 0;
      const found = new Map<number, { kind: Token["kind"]; end: number }>();
      for (const { kind, text: written } of tokens) {
        const span = spans.get(at);
        if (kind === "keyword" && statementKeywords.has(written)) {
          expect(span, `${written} at ${at} in ${code}`).toBeUndefined();
        } else if (classified.has(kind) || (kind === "text" && span?.kind === "text")) {
          found.set(at, { kind, end: at + written.length });
        }
        at += written.length;
      }
      expect(found).toEqual(spans);
    }),
    { numRuns: 200 },
  );
});

test("a control's kind is the one its generated control allows for every prop of every component: a switch for a boolean, radios or a select of the same options for a select, a colour, a scale or a text field for text, a number field for a number, a JSON field for an object, and none where the controls have none", () => {
  const allowed: Record<string, readonly string[]> = {
    boolean: ["switch"],
    select: ["segmented", "select"],
    text: ["color", "scale", "text"],
    number: ["number"],
    object: ["json"],
    none: ["fixed"],
  };
  const problems = components.flatMap((name) =>
    (specs[name] ?? []).flatMap((spec: PropSpec) => {
      const kind = kindOf(spec);
      const control = spec.control === false ? "none" : spec.control.type;
      const options = "options" in kind ? kind.options : spec.options;
      return (allowed[control] ?? []).includes(kind.kind) &&
        JSON.stringify(options) === JSON.stringify(spec.options)
        ? []
        : [`${name}'s ${spec.name}: a ${control} control drawn as ${JSON.stringify(kind)}`];
    }),
  );

  expect(components.length).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});

test("no value and no defaultValue of a component is written as JSON, since each takes text or a number", () => {
  const values = components.flatMap((name) =>
    (specs[name] ?? [])
      .filter((given) => ["value", "defaultValue"].includes(given.name))
      .map((given) => ({ prop: `${name}'s ${given.name}`, kind: kindOf(given).kind })),
  );

  expect(values).not.toEqual([]);
  expect(values.filter(({ kind }) => kind === "json")).toEqual([]);
});

const spec = (given: Partial<PropSpec>): PropSpec => ({
  name: "prop",
  group: "Props",
  shared: false,
  type: "string",
  description: "",
  required: false,
  control: { type: "text" },
  literals: [],
  open: "text",
  ...given,
});

test(
  "a closed union is radios while it has at most five options whose labels fit 24 characters, else a select with a Default item only when the prop can be unset; a scale is a slider only with a scale and keys; a colour comes from the library's colour type",
  { tags: ["rule:configurator-draws-prop-control"] },
  () => {
    const select = (options: Value[], given: Partial<PropSpec> = {}) =>
      kindOf(spec({ control: { type: "select" }, options: options as string[], ...given }));

    expect(select(["default", "filled", "unstyled"]).kind).toBe("segmented");
    expect(select(["a", "b", "c", "d", "e"]).kind).toBe("segmented");
    expect(select(["a", "b", "c", "d", "e", "f"]).kind).toBe("select");
    expect(select(["horizontal", "vertical", "diagonals"]).kind).toBe("select");
    expect(select(["a", "b", "c", "d", "e", "f"])).toMatchObject({ unset: true });
    expect(select(["a", "b", "c", "d", "e", "f"], { defaultValue: "a" })).toMatchObject({
      unset: false,
    });
    expect(select(["a", "b", "c", "d", "e", "f"], { required: true })).toMatchObject({
      unset: false,
    });
    expect(kindOf(spec({ literals: ["sm", "lg"], scale: "radius" }))).toEqual({
      kind: "scale",
      steps: ["sm", "lg"],
      free: "text",
    });
    expect(kindOf(spec({ literals: ["sm", "lg"] })).kind).toBe("text");
    expect(kindOf(spec({ color: { palettes: ["red"], shades: ["6"] } })).kind).toBe("color");
    expect(canBeUnset(spec({}))).toBe(true);
  },
);

test("text that JSX would not keep as written, repeated spaces or a tab among them, is printed as a string in braces", () => {
  const printed = (children: string) =>
    codeOf(printElement({ name: "Button", from, props: [], children }));

  expect(printed("Save it")).toContain(">Save it</Button>");
  expect(printed("'  !")).toContain(`>{"'  !"}</Button>`);
  expect(printed("a\tb")).toContain(`>{"a\\tb"}</Button>`);
});

test("an object's keys are printed in the object's own order, which decides the order of the declarations it gives", () => {
  const printed = codeOf(
    printElement({ name: "Box", from, props: [["styles", { root: { top: 0, left: 1 } }]] }),
  );

  expect(printed).toContain("styles={{ root: { top: 0, left: 1 } }}");
});

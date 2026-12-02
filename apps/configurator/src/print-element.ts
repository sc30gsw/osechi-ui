import type { ConfiguratorInput, Element, PlainData, Token, TokenKind, Value } from "#/src/spec.ts";

export const libraryPackage = "@solix/core";
export const demoName = "Demo";
/** Past this many characters of attributes, the code puts one attribute on each line. */
export const lineWidth = 60;

const identifier = /^[A-Za-z_$][\w$]*$/;
const safeAttribute = /^[^"&\r\n]*$/;
/** Text that JSX keeps as written: words split by single spaces, none of JSX's own characters. */
const safeText = /^[^\s{}<>&]+(?: [^\s{}<>&]+)*$/;

function token(kind: TokenKind, text: string): Token {
  return { kind, text };
}

const space = token("text", " ");

function punctuation(text: string): Token {
  return token("punctuation", text);
}

function joined(parts: readonly (readonly Token[])[], between: readonly Token[]): Token[] {
  return parts.flatMap((part, at) => (at === 0 ? [...part] : [...between, ...part]));
}

function stringTokens(value: string): Token[] {
  return [token("string", JSON.stringify(value))];
}

function literalTokens(value: Value | null): Token[] {
  if (value === null) return [token("keyword", "null")];
  if (typeof value === "string") return stringTokens(value);
  if (typeof value === "boolean") return [token("keyword", String(value))];
  if (typeof value === "number") return numberTokens(value);
  return dataTokens(value);
}

function numberTokens(value: number): Token[] {
  return value < 0 || Object.is(value, -0)
    ? [punctuation("-"), token("number", String(Math.abs(value)))]
    : [token("number", String(value))];
}

function isList(value: PlainData): value is readonly (Value | null)[] {
  return Array.isArray(value);
}

/** `__proto__` written as a key sets the prototype, so it is written computed. */
const prototypeKey = "__proto__";

function keyTokens(key: string): Token[] {
  if (key === prototypeKey) return [punctuation("["), ...stringTokens(key), punctuation("]")];
  return [identifier.test(key) ? token("text", key) : token("string", JSON.stringify(key))];
}

function dataTokens(value: PlainData): Token[] {
  if (isList(value)) {
    return [
      punctuation("["),
      ...joined(value.map(literalTokens), [punctuation(","), space]),
      punctuation("]"),
    ];
  }
  const entries = Object.keys(value).map((key) => [
    ...keyTokens(key),
    punctuation(":"),
    space,
    ...literalTokens(value[key] ?? null),
  ]);
  return entries.length === 0
    ? [punctuation("{"), punctuation("}")]
    : [
        punctuation("{"),
        space,
        ...joined(entries, [punctuation(","), space]),
        space,
        punctuation("}"),
      ];
}

/** One attribute as JSX writes it: a bare name for `true`, quotes for a safe string, braces otherwise. */
export function attributeTokens(name: string, value: Value): Token[] {
  const named = token("attribute", name);
  if (value === true) return [named];
  if (typeof value === "string" && safeAttribute.test(value)) {
    return [named, punctuation("="), token("string", `"${value}"`)];
  }
  return [named, punctuation("="), punctuation("{"), ...literalTokens(value), punctuation("}")];
}

function childrenTokens(children: string): Token[] {
  return safeText.test(children)
    ? [token("text", children)]
    : [punctuation("{"), ...stringTokens(children), punctuation("}")];
}

function textOf(tokens: readonly Token[]): string {
  return tokens.map(({ text }) => text).join("");
}

/** The attributes of an element, one line or one per line as they are long. */
export function attributesOf(element: Element): Token[][] {
  return element.props.map(([name, value]) => attributeTokens(name, value));
}

function line(depth: number, tokens: readonly Token[]): Token[] {
  return [token("text", `${"  ".repeat(depth)}`), ...tokens, token("text", "\n")];
}

function elementTokens(element: Element): Token[] {
  const attributes = attributesOf(element);
  const tag = token("tag", element.name);
  const children = element.children === undefined ? undefined : childrenTokens(element.children);
  const inline = textOf(attributes.flat()).length + attributes.length <= lineWidth;
  if (inline) {
    const opening = [
      punctuation("<"),
      tag,
      ...attributes.flatMap((attribute) => [space, ...attribute]),
    ];
    const whole =
      children === undefined
        ? [...opening, space, punctuation("/>")]
        : [...opening, punctuation(">"), ...children, punctuation("</"), tag, punctuation(">")];
    return [
      token("text", "  "),
      token("keyword", "return"),
      space,
      ...whole,
      punctuation(";"),
      token("text", "\n"),
    ];
  }
  return [
    token("text", "  "),
    token("keyword", "return"),
    space,
    punctuation("("),
    token("text", "\n"),
    ...line(2, [punctuation("<"), tag]),
    ...attributes.flatMap((attribute) => line(3, attribute)),
    ...(children === undefined
      ? line(2, [punctuation("/>")])
      : [
          ...line(2, [punctuation(">")]),
          ...line(3, children),
          ...line(2, [punctuation("</"), tag, punctuation(">")]),
        ]),
    token("text", "  "),
    punctuation(")"),
    punctuation(";"),
    token("text", "\n"),
  ];
}

/** The import line of a snippet: the component from the library. */
export function importTokens(name: string): Token[] {
  return [
    token("keyword", "import"),
    space,
    punctuation("{"),
    space,
    token("text", name),
    space,
    punctuation("}"),
    space,
    token("keyword", "from"),
    space,
    ...stringTokens(libraryPackage),
    punctuation(";"),
    token("text", "\n"),
  ];
}

/**
 * The code of a module whose `Demo` renders the element: what the configurator shows and copies,
 * split into tokens so the code view can colour each kind.
 */
export function printElement(element: Element): Token[] {
  return [
    ...importTokens(element.name),
    token("text", "\n"),
    token("keyword", "export"),
    space,
    token("keyword", "function"),
    space,
    token("text", demoName),
    punctuation("("),
    punctuation(")"),
    space,
    punctuation("{"),
    token("text", "\n"),
    ...elementTokens(element),
    punctuation("}"),
    token("text", "\n"),
  ];
}

/** The text of a list of tokens. */
export function codeOf(tokens: readonly Token[]): string {
  return textOf(tokens);
}

/** The code of a scene: its own text, with the printed attributes where it spreads its props. */
export function sceneTokens(
  before: readonly Token[],
  attributes: readonly (readonly Token[])[],
  after: readonly Token[],
): Token[] {
  return [...before, ...attributes.flatMap((attribute) => [space, ...attribute]), ...after];
}

/** The code the configurator shows for an element: its scene's text, or a module of its own. */
export function snippetTokens(input: ConfiguratorInput, element: Element): Token[] {
  const scene = input.scene;
  return scene === undefined
    ? printElement(element)
    : sceneTokens(scene.before, attributesOf(element), scene.after);
}

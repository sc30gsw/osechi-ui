import type { ConfiguratorInput, Element, PlainData, Token, TokenKind, Value } from "#/src/spec.ts";

export const libraryPackage = "@osechi/core";
export const demoName = "Demo";
export const lineWidth = 60;

const identifier = /^[A-Za-z_$][\w$]*$/;
const safeAttribute = /^[^"&\r\n]*$/;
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

export function codeOf(tokens: readonly Token[]): string {
  return tokens.map(({ text }) => text).join("");
}

function attributesOf(element: Element): Token[][] {
  return element.props.map(([name, value]) => attributeTokens(name, value));
}

function line(depth: number, tokens: readonly Token[]): Token[] {
  return [token("text", `${"  ".repeat(depth)}`), ...tokens, token("text", "\n")];
}

function elementTokens(element: Element): Token[] {
  const attributes = attributesOf(element);
  const tag = token("tag", element.name);
  const children = element.children === undefined ? undefined : childrenTokens(element.children);
  const inline = codeOf(attributes.flat()).length + attributes.length <= lineWidth;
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

function importTokens(name: string): Token[] {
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

/**
 * Writes each `props.<name>` a scene reads as the value the control gives it, since the printed
 * code takes no props: the same value the spread gives the element the configurator sets, or
 * `undefined` when no control gives it. A read the generator refused never reaches here.
 */
function substituteReads(
  tokens: readonly Token[],
  values: Readonly<Record<string, Value>>,
): Token[] {
  const out: Token[] = [];
  for (let at = 0; at < tokens.length; at += 1) {
    const [first, dot, name] = tokens.slice(at, at + 3);
    if (
      first?.kind === "text" &&
      first.text === "props" &&
      dot?.kind === "punctuation" &&
      dot.text === "." &&
      name?.kind === "text" &&
      identifier.test(name.text)
    ) {
      const value = values[name.text];
      out.push(...(value === undefined ? [token("keyword", "undefined")] : literalTokens(value)));
      at += 2;
    } else {
      out.push(tokens[at] as Token);
    }
  }
  return out;
}

export function sceneTokens(
  before: readonly Token[],
  attributes: readonly (readonly Token[])[],
  after: readonly Token[],
  values: Readonly<Record<string, Value>>,
): Token[] {
  return substituteReads(
    [...before, ...attributes.flatMap((attribute) => [space, ...attribute]), ...after],
    values,
  );
}

export function snippetTokens(input: ConfiguratorInput, element: Element): Token[] {
  const scene = input.scene;
  return scene === undefined
    ? printElement(element)
    : sceneTokens(scene.before, attributesOf(element), scene.after, {
        ...Object.fromEntries(element.props),
        ...(element.children === undefined ? {} : { children: element.children }),
      });
}

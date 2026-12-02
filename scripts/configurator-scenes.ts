import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Token, TokenKind } from "#/apps/configurator/src/spec.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { type CompileError, descendants, openProgram, parseText, ts } from "#/scripts/syntax.ts";

/** The text of a scene on either side of where it spreads its props, split into tokens. */
type SceneText = { readonly before: readonly Token[]; readonly after: readonly Token[] };

export const sceneDirectory = join(repositoryRoot, "apps/configurator/scenes");
const scenePattern = "*.tsx";
const demoName = "Demo";
const propsName = "props";
const keywords = new Set([
  "as",
  "const",
  "else",
  "export",
  "false",
  "from",
  "function",
  "if",
  "import",
  "let",
  "new",
  "null",
  "return",
  "true",
  "type",
  "typeof",
  "undefined",
]);
const word = /[A-Za-z_$][\w$]*/y;
const whitespace = /\s+/y;

type Span = { readonly kind: TokenKind; readonly end: number };
type Marked = { readonly node: ts.Node; readonly kind: TokenKind };

const keywordLiterals = new Set([
  ts.SyntaxKind.TrueKeyword,
  ts.SyntaxKind.FalseKeyword,
  ts.SyntaxKind.NullKeyword,
]);
const tagHolders = new Set([
  ts.SyntaxKind.JsxOpeningElement,
  ts.SyntaxKind.JsxSelfClosingElement,
  ts.SyntaxKind.JsxClosingElement,
]);

function literalKind(node: ts.Node): TokenKind | undefined {
  if (ts.isStringLiteral(node)) return "string";
  if (ts.isNumericLiteral(node)) return "number";
  return keywordLiterals.has(node.kind) ? "keyword" : undefined;
}

function markedOf(node: ts.Node): Marked | undefined {
  if (ts.isJsxAttribute(node)) return { node: node.name, kind: "attribute" };
  if (tagHolders.has(node.kind) && "tagName" in node) {
    return { node: node.tagName as ts.Node, kind: "tag" };
  }
  const kind = literalKind(node);
  return kind === undefined ? undefined : { node, kind };
}

function jsxTextSpan(node: ts.Node): [number, Span] | undefined {
  if (!ts.isJsxText(node)) return undefined;
  const words = node.text.trim();
  if (words.length === 0) return undefined;
  const at = node.getEnd() - node.text.length + node.text.indexOf(words);
  return [at, { kind: "text", end: at + words.length }];
}

/** Where the TypeScript parser finds an attribute, a tag, a string, a number, a keyword literal or JSX text. */
function spansOf(text: string): Map<number, Span> {
  const source = parseText(text, ".tsx");
  const spans = new Map<number, Span>();
  for (const node of descendants(source)) {
    const marked = markedOf(node);
    if (marked !== undefined) {
      spans.set(marked.node.getStart(source), { kind: marked.kind, end: marked.node.getEnd() });
    }
    const words = jsxTextSpan(node);
    if (words !== undefined) spans.set(...words);
  }
  return spans;
}

/** The text split into tokens of the kinds the parser gives, the rest as words and punctuation. */
function tokensOf(text: string): Token[] {
  const spans = spansOf(text);
  const tokens: Token[] = [];
  let at = 0;
  while (at < text.length) {
    const span = spans.get(at);
    if (span !== undefined) {
      tokens.push({ kind: span.kind, text: text.slice(at, span.end) });
      at = span.end;
      continue;
    }
    whitespace.lastIndex = at;
    word.lastIndex = at;
    const blank = whitespace.exec(text)?.[0];
    const named = blank === undefined ? word.exec(text)?.[0] : undefined;
    const taken = blank ?? named ?? text.charAt(at);
    const kind: TokenKind =
      blank !== undefined
        ? "text"
        : named === undefined
          ? "punctuation"
          : keywords.has(named)
            ? "keyword"
            : "text";
    tokens.push({ kind, text: taken });
    at += taken.length;
  }
  return tokens;
}

function splitAt(tokens: readonly Token[], cut: number): SceneText {
  const before: Token[] = [];
  const after: Token[] = [];
  let at = 0;
  for (const token of tokens) {
    const end = at + token.text.length;
    if (end <= cut) before.push(token);
    else if (at >= cut) after.push(token);
    else {
      before.push({ kind: token.kind, text: token.text.slice(0, cut - at) });
      after.push({ kind: token.kind, text: token.text.slice(cut - at) });
    }
    at = end;
  }
  return { before, after };
}

function problem(file: string, message: string): Error {
  return new Error(`${file}: ${message}`);
}

/**
 * A scene's code as the configurator prints it: the module's own text, with `Demo` taking no
 * props, the import of its props type dropped, and the spread of its props cut out, where the
 * configurator puts the printed attributes.
 */
export function sceneTextOf(
  file: string,
  text: string = readFileSync(file, "utf8"),
  printed: ReadonlySet<string> = new Set(),
): SceneText {
  const source = parseText(text, ".tsx");
  const nodes = descendants(source);
  const spreads = nodes.filter(
    (node) =>
      ts.isJsxSpreadAttribute(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === propsName,
  );
  if (spreads.length !== 1) {
    throw problem(
      file,
      `a scene spreads its props once, on the element the configurator sets, but this one spreads them ${spreads.length} times.`,
    );
  }
  const [spread] = spreads;
  const written = descendants(spread.parent).flatMap((attribute) =>
    ts.isJsxAttribute(attribute) &&
    attribute.parent === spread.parent &&
    printed.has(attribute.name.getText())
      ? [attribute.name.getText()]
      : [],
  );
  if (written.length > 0) {
    throw problem(
      file,
      `the element the configurator sets writes ${written.join(", ")}, which a control prints too, so the code would give it twice. Leave it to the control, and give a starting value in the stories' args.`,
    );
  }
  const demo = source.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === demoName,
  );
  const [parameter, ...others] = demo?.parameters ?? [];
  if (demo === undefined || parameter === undefined || others.length > 0) {
    throw problem(file, `a scene exports one function ${demoName} that takes its props.`);
  }
  const uses = nodes.filter(
    (node) => ts.isIdentifier(node) && node.text === propsName && node !== parameter.name,
  );
  if (uses.length !== 1) {
    throw problem(
      file,
      `${demoName} reads its props only in their spread, since the printed code takes none.`,
    );
  }
  const typeName =
    parameter.type !== undefined &&
    ts.isTypeReferenceNode(parameter.type) &&
    ts.isIdentifier(parameter.type.typeName)
      ? parameter.type.typeName.text
      : undefined;
  const imported = nodes.find(
    (node): node is ts.ImportSpecifier =>
      ts.isImportSpecifier(node) && node.name.text === typeName && node.isTypeOnly,
  );
  const edits = [
    ...(imported === undefined ? [] : [{ start: imported.pos - 1, end: imported.end, text: "" }]),
    { start: parameter.pos, end: parameter.end, text: "" },
    { start: spread.pos, end: spread.end, text: "" },
  ].sort((one, other) => other.start - one.start);
  const shown = edits.reduce(
    (edited, { start, end, text: replacement }) =>
      `${edited.slice(0, start)}${replacement}${edited.slice(end)}`,
    text,
  );
  const cut = edits
    .filter(({ start }) => start < spread.pos)
    .reduce((at, { start, end }) => at - (end - start), spread.pos);
  return splitAt(tokensOf(shown), cut);
}

/** The scene of each component that has one, refusing an attribute a control of its props prints. */
export function scenesIn(
  directory: string = sceneDirectory,
  printedOf: (component: string) => ReadonlySet<string> = () => new Set(),
): Record<string, SceneText> {
  return Object.fromEntries(
    globSync(scenePattern, { cwd: directory }).map((file) => {
      const component = basename(file, ".tsx");
      return [component, sceneTextOf(join(directory, file), undefined, printedOf(component))];
    }),
  );
}

export function sceneFilesIn(directory: string = sceneDirectory): string[] {
  return globSync(scenePattern, { cwd: directory }).map((file) => join(directory, file));
}

/** What the type checker finds wrong in each printed module, read together in one program. */
export function compileErrorsOf(files: readonly string[]): Map<string, readonly CompileError[]> {
  const program = openProgram(files);
  try {
    return new Map(files.map((file) => [file, program.errorsIn(file)]));
  } finally {
    program.dispose();
  }
}

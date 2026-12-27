export const characterThatEndsADeclaration = /[;{}]/;

export function declarable<V>(value: V | null | undefined): V | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return value;
  return value.trim() === "" || endsADeclaration(value) ? undefined : value;
}

export function booleanAttribute(value: boolean | "" | null | undefined): boolean {
  return value === true || value === "";
}

const characterThatLeavesItsPlace = /[<!\\\0]|\/\*/;

const quotes = ['"', "'"];

const lineBreaks = ["\n", "\r", "\f"];

const whitespace = [" ", "\t", ...lineBreaks];

const hexDigit = /[0-9a-f]/i;

const leadingNumber = /^[+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?/i;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

const commentOpenOfHtml = "<!--";

const replacement = "\uFFFD";

type TokenKind =
  | "whitespace"
  | "comment"
  | "string"
  | "bad-string"
  | "url"
  | "bad-url"
  | "ident"
  | "number"
  | "hash"
  | "open"
  | "close"
  | "semicolon"
  | "colon"
  | "delim";

type Token = {
  readonly kind: TokenKind;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly decoded: string;
  readonly open: boolean;
};

type Scan = {
  readonly tokens: Token[];
  readonly open: string[];
};

function isNonPrintable(character: string): boolean {
  const code = character.charCodeAt(0);
  return code <= 0x08 || code === 0x0b || (code >= 0x0e && code <= 0x1f) || code === 0x7f;
}

function isNameStart(character: string): boolean {
  return /[a-z_\0]/i.test(character) || character.charCodeAt(0) >= 0x80;
}

function isName(character: string): boolean {
  return isNameStart(character) || /[0-9-]/.test(character);
}

function isValidEscape(text: string, at: number): boolean {
  const next = text[at + 1];
  return text[at] === "\\" && next !== undefined && !lineBreaks.includes(next);
}

function afterWhitespace(text: string, at: number): number {
  let end = at;
  while (whitespace.includes(text[end] ?? "")) end += 1;
  return end;
}

function hexDecoded(hex: string): string {
  const code = Number.parseInt(hex, 16);
  if (code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return replacement;
  return String.fromCodePoint(code);
}

function afterHexWhitespace(text: string, at: number): number {
  if (text[at] === "\r" && text[at + 1] === "\n") return at + 2;
  if (whitespace.includes(text[at] ?? "")) return at + 1;
  return at;
}

function afterHexEscape(
  text: string,
  at: number,
): { readonly end: number; readonly decoded: string } {
  let end = at + 1;
  let hex = "";
  while (hex.length < 6 && hexDigit.test(text[end] ?? "")) {
    hex += text[end];
    end += 1;
  }
  return { end: afterHexWhitespace(text, end), decoded: hexDecoded(hex) };
}

function afterEscape(text: string, at: number): { readonly end: number; readonly decoded: string } {
  const next = at + 1;
  if (next >= text.length) return { end: next, decoded: replacement };
  if (hexDigit.test(text[next] ?? "")) return afterHexEscape(text, at);
  return { end: next + 1, decoded: text[next] ?? replacement };
}

function afterName(text: string, at: number): { readonly end: number; readonly decoded: string } {
  let end = at;
  let decoded = "";
  while (end < text.length) {
    const character = text[end] ?? "";
    if (isName(character)) {
      decoded += character;
      end += 1;
    } else if (isValidEscape(text, end)) {
      const escaped = afterEscape(text, end);
      decoded += escaped.decoded;
      end = escaped.end;
    } else break;
  }
  return { end, decoded };
}

function startsIdent(text: string, at: number): boolean {
  const character = text[at] ?? "";
  if (isNameStart(character) || isValidEscape(text, at)) return true;
  if (character !== "-") return false;
  const next = text[at + 1] ?? "";
  return next === "-" || isNameStart(next) || isValidEscape(text, at + 1);
}

function startsHash(text: string, at: number): boolean {
  if (text[at] !== "#") return false;
  const next = text[at + 1] ?? "";
  return isName(next) || isValidEscape(text, at + 1);
}

function token(
  kind: TokenKind,
  text: string,
  start: number,
  end: number,
  decoded: string,
  open: boolean,
): Token {
  return { kind, start, end, text: text.slice(start, end), decoded, open };
}

function stringEscapeSkip(text: string, at: number): number | undefined {
  if (text[at] !== "\\") return undefined;
  if (text[at + 1] === "\r" && text[at + 2] === "\n") return at + 3;
  if (lineBreaks.includes(text[at + 1] ?? "")) return at + 2;
  if (at + 1 >= text.length) return at + 1;
  return undefined;
}

function stringTakesEscape(text: string, at: number): boolean {
  return isValidEscape(text, at) || (text[at] === "\\" && hexDigit.test(text[at + 1] ?? ""));
}

function scanString(text: string, at: number): Token {
  const quote = text[at] ?? "";
  let end = at + 1;
  let decoded = "";
  while (end < text.length) {
    const character = text[end] ?? "";
    if (character === quote) return token("string", text, at, end + 1, decoded, false);
    if (lineBreaks.includes(character)) return token("bad-string", text, at, end, decoded, true);
    const skipped = stringEscapeSkip(text, end);
    if (skipped !== undefined) {
      end = skipped;
    } else if (stringTakesEscape(text, end)) {
      const escaped = afterEscape(text, end);
      decoded += escaped.decoded;
      end = escaped.end;
    } else {
      decoded += character;
      end += 1;
    }
  }
  return token("string", text, at, text.length, decoded, true);
}

function urlKind(bad: boolean): TokenKind {
  return bad ? "bad-url" : "url";
}

function urlStartsBad(text: string, at: number): boolean {
  const character = text[at] ?? "";
  const escapesALineBreak = character === "\\" && lineBreaks.includes(text[at + 1] ?? "");
  return (
    escapesALineBreak ||
    quotes.includes(character) ||
    character === "(" ||
    isNonPrintable(character)
  );
}

function urlAfterSpace(
  text: string,
  at: number,
  end: number,
  decoded: string,
): { readonly token: Token | undefined; readonly end: number } {
  const closing = afterWhitespace(text, end);
  if (text[closing] === ")") {
    return { token: token("url", text, at, closing + 1, decoded, false), end: closing + 1 };
  }
  if (closing >= text.length) {
    return { token: token("url", text, at, text.length, decoded, true), end: text.length };
  }
  return { token: undefined, end: closing };
}

function urlConsumed(
  text: string,
  end: number,
  decoded: string,
): { readonly decoded: string; readonly end: number } {
  const character = text[end] ?? "";
  if (character === "\\" && isValidEscape(text, end)) {
    const escaped = afterEscape(text, end);
    return { decoded: decoded + escaped.decoded, end: escaped.end };
  }
  return { decoded: decoded + character, end: end + 1 };
}

function scanUrl(text: string, at: number): Token {
  let end = afterWhitespace(text, at);
  let decoded = "";
  let bad = false;
  while (end < text.length) {
    const character = text[end] ?? "";
    if (character === ")") return token(urlKind(bad), text, at, end + 1, decoded, false);
    if (!bad && whitespace.includes(character)) {
      const spaced = urlAfterSpace(text, at, end, decoded);
      if (spaced.token !== undefined) return spaced.token;
      bad = true;
      end = spaced.end;
    } else if (!bad && urlStartsBad(text, end)) {
      bad = true;
      end += 1;
    } else {
      const consumed = urlConsumed(text, end, decoded);
      decoded = consumed.decoded;
      end = consumed.end;
    }
  }
  return token(urlKind(bad), text, at, text.length, decoded, true);
}

function scanComment(text: string, at: number): Token {
  const close = text.indexOf("*/", at + 2);
  if (close === -1) return token("comment", text, at, text.length, "", true);
  return token("comment", text, at, close + 2, "", false);
}

function scanIdentOrUrl(text: string, at: number): Token {
  const name = afterName(text, at);
  if (name.decoded.toLowerCase() !== "url" || text[name.end] !== "(") {
    return token("ident", text, at, name.end, name.decoded, false);
  }
  const quoted = afterWhitespace(text, name.end + 1);
  if (quotes.includes(text[quoted] ?? "")) {
    return token("ident", text, at, name.end, name.decoded, false);
  }
  const url = scanUrl(text, name.end + 1);
  return {
    kind: url.kind,
    start: at,
    end: url.end,
    text: text.slice(at, url.end),
    decoded: url.decoded,
    open: url.open,
  };
}

function scanNumber(text: string, at: number): Token | undefined {
  const digits = leadingNumber.exec(text.slice(at))?.[0];
  if (digits === undefined) return undefined;
  const end = at + digits.length;
  const unit = startsIdent(text, end) ? afterName(text, end) : { end, decoded: "" };
  return token("number", text, at, unit.end, digits + unit.decoded, false);
}

function scanHash(text: string, at: number): Token {
  const name = afterName(text, at + 1);
  return token("hash", text, at, name.end, name.decoded, false);
}

function scanAt(text: string, at: number): Token | undefined {
  if (text[at] !== "@" || !startsIdent(text, at + 1)) return undefined;
  const name = afterName(text, at + 1);
  return token("ident", text, at, name.end, name.decoded, false);
}

function scanBackslash(text: string, at: number): Token {
  if (!isValidEscape(text, at)) return token("delim", text, at, at + 1, "\\", false);
  const escaped = afterEscape(text, at);
  return token("delim", text, at, escaped.end, escaped.decoded, false);
}

function scanBracket(text: string, at: number, open: string[]): Token | undefined {
  const character = text[at] ?? "";
  if (Object.hasOwn(closerOf, character)) {
    open.push(closerOf[character] ?? "");
    return token("open", text, at, at + 1, character, false);
  }
  if (!Object.values(closerOf).includes(character)) return undefined;
  if (open.at(-1) === character) open.pop();
  return token("close", text, at, at + 1, character, false);
}

function nextToken(text: string, at: number, open: string[]): Token {
  const character = text[at] ?? "";
  if (whitespace.includes(character)) {
    const end = afterWhitespace(text, at);
    return token("whitespace", text, at, end, text.slice(at, end), false);
  }
  if (character === "/" && text[at + 1] === "*") return scanComment(text, at);
  if (text.startsWith(commentOpenOfHtml, at)) {
    return token("delim", text, at, at + commentOpenOfHtml.length, commentOpenOfHtml, false);
  }
  if (quotes.includes(character)) return scanString(text, at);
  const number = scanNumber(text, at);
  if (number !== undefined) return number;
  if (startsIdent(text, at)) return scanIdentOrUrl(text, at);
  if (startsHash(text, at)) return scanHash(text, at);
  const atRule = scanAt(text, at);
  if (atRule !== undefined) return atRule;
  if (character === "\\") return scanBackslash(text, at);
  const bracket = scanBracket(text, at, open);
  if (bracket !== undefined) return bracket;
  if (character === ";") return token("semicolon", text, at, at + 1, character, false);
  if (character === ":") return token("colon", text, at, at + 1, character, false);
  return token("delim", text, at, at + 1, character, false);
}

function scan(text: string): Scan {
  const tokens: Token[] = [];
  const open: string[] = [];
  let at = 0;
  while (at < text.length) {
    const next = nextToken(text, at, open);
    tokens.push(next);
    at = next.end;
  }
  return { tokens, open };
}

function bracketsMatch(tokens: readonly Token[]): boolean {
  const open: string[] = [];
  for (const each of tokens) {
    if (each.kind === "open") open.push(closerOf[each.text] ?? "");
    else if (each.kind === "close" && open.pop() !== each.text) return false;
  }
  return open.length === 0;
}

function tokenIsClosed(each: Token): boolean {
  return !each.open && each.kind !== "bad-url" && each.kind !== "bad-string";
}

function isClosed(text: string): boolean {
  const scanned = scan(text);
  return bracketsMatch(scanned.tokens) && scanned.tokens.every(tokenIsClosed);
}

const tokensThatHoldAnyCharacter: ReadonlySet<TokenKind> = new Set(["string", "url"]);

function endsADeclaration(text: string): boolean {
  if (!characterThatEndsADeclaration.test(text)) return false;
  if (trailingBackslash(text) || !isClosed(text)) return true;
  return scan(text).tokens.some(
    ({ kind, text: written }) =>
      written === "\\" ||
      (!tokensThatHoldAnyCharacter.has(kind) && characterThatEndsADeclaration.test(written)),
  );
}

const wholeUrls = ["url", "ident open string close"];

function isOneUrl(text: string): boolean {
  const { tokens } = scan(text);
  const kinds = tokens.filter((each) => each.kind !== "whitespace").map((each) => each.kind);
  return wholeUrls.includes(kinds.join(" ")) && tokens.every(tokenIsClosed);
}

export function urlOf(address: string): string {
  const asGiven = `url(${address})`;
  if (isOneUrl(asGiven)) return asGiven;
  const escaped = address.replace(
    /["\\\n\r\f]/g,
    (character) => `\\${character.charCodeAt(0).toString(16)} `,
  );
  return `url("${escaped}")`;
}

function trailingBackslash(text: string): boolean {
  let count = 0;
  for (let at = text.length - 1; at >= 0 && text[at] === "\\"; at -= 1) count += 1;
  return count % 2 === 1;
}

function closerOfOpen(each: Token): string {
  if (!each.open) return "";
  if (each.kind === "comment") return "*/";
  if (each.kind === "string") return each.text[0] ?? "";
  if (each.kind === "url" || each.kind === "bad-url") return ")";
  return "";
}

export function writtenStyle(text: string): string {
  const kept = trailingBackslash(text) ? text.slice(0, -1) : text;
  const scanned = scan(kept);
  return kept + scanned.tokens.map(closerOfOpen).join("") + [...scanned.open].reverse().join("");
}

const escapeAtEnd = /(?<!\\)(?:\\\\)*\\$/;

function trimmed(text: string): string {
  const inner = text.trim();
  return escapeAtEnd.test(inner) ? text.trimStart().slice(0, inner.length + 1) : inner;
}

function isBlank(value: string): boolean {
  return scan(value).tokens.every((each) => each.kind === "whitespace" || each.kind === "comment");
}

function withoutImportant(value: string): string {
  const scanned = scan(value);
  const tokens = scanned.tokens.filter(
    (each) => each.kind !== "whitespace" && each.kind !== "comment",
  );
  const last = tokens.at(-1);
  const bang = tokens.at(-2);
  if (
    last?.kind === "ident" &&
    !last.text.startsWith("@") &&
    last.decoded.toLowerCase() === "important" &&
    bang?.kind === "delim" &&
    bang.text === "!"
  ) {
    return trimmed(value.slice(0, bang.start));
  }
  return value;
}

function afterBracket(open: string[], each: Token): void {
  if (each.kind === "open") open.push(closerOf[each.text] ?? "");
  else if (each.kind === "close" && open.at(-1) === each.text) open.pop();
}

export function mapWords(text: string, write: (word: string) => string): string {
  const open: string[] = [];
  let mapped = "";
  let word = "";
  const writeWord = () => {
    if (word !== "") mapped += write(word);
    word = "";
  };
  for (const each of scan(text).tokens) {
    afterBracket(open, each);
    if (open.length === 0 && (each.kind === "whitespace" || each.text === ",")) {
      writeWord();
      mapped += each.kind === "whitespace" ? " " : ",";
    } else word += each.text;
  }
  writeWord();
  return trimmed(mapped);
}

function colonAt(tokens: readonly Token[]): number {
  const open: string[] = [];
  for (const [index, each] of tokens.entries()) {
    afterBracket(open, each);
    if (each.kind === "colon" && open.length === 0) return index;
  }
  return -1;
}

function groupsOf(tokens: readonly Token[]): {
  readonly groups: Token[][];
  readonly dropped: Set<number>;
} {
  const groups: Token[][] = [[]];
  const dropped = new Set<number>();
  const open: string[] = [];
  for (const each of tokens) {
    if (each.kind === "semicolon" && open.length === 0) {
      groups.push([]);
      continue;
    }
    afterBracket(open, each);
    if (each.kind === "bad-string") dropped.add(groups.length - 1);
    groups[groups.length - 1]?.push(each);
  }
  return { groups, dropped };
}

function declarationOf(
  text: string,
  group: readonly Token[],
): readonly [property: string, value: string] | undefined {
  const colon = colonAt(group);
  if (colon === -1) return undefined;
  const named = group
    .slice(0, colon)
    .filter((each) => each.kind !== "whitespace" && each.kind !== "comment");
  const ident = named.length === 1 ? named[0] : undefined;
  if (ident?.kind !== "ident" || ident.text.startsWith("@")) return undefined;
  const colonStart = group[colon]?.start ?? 0;
  const end = group.at(-1)?.end ?? colonStart;
  const property = ident.decoded;
  const written = withoutImportant(trimmed(text.slice(colonStart + 1, end)));
  const value = isBlank(written) ? "" : written;
  const valued = value !== "" || property.startsWith("--");
  if (property === "" || !valued) return undefined;
  return [property, value];
}

export function declarationsIn(text: string): (readonly [property: string, value: string])[] {
  const { groups, dropped } = groupsOf(scan(text).tokens);
  return groups.flatMap((group, index) => {
    if (dropped.has(index) || group.length === 0) return [];
    const declaration = declarationOf(text, group);
    return declaration === undefined ? [] : [declaration];
  });
}

export function rewrittenOn(
  property: string,
  text: string,
  write: (value: string) => string,
): string {
  let written = "";
  let at = 0;
  for (const group of groupsOf(scan(text).tokens).groups) {
    const [first, last] = [group[0], group.at(-1)];
    const declaration = declarationOf(text, group);
    if (!first || !last || declaration?.[0].toLowerCase() !== property) continue;
    written += `${text.slice(at, first.start)}${property}:${write(declaration[1])}`;
    at = last.end;
  }
  return written + text.slice(at);
}

export function withoutImportantOn(property: string, text: string): string {
  return rewrittenOn(property, text, (value) => value);
}

export function isWritable(text: string): boolean {
  return (
    text.trim() !== "" &&
    !characterThatEndsADeclaration.test(text) &&
    !characterThatLeavesItsPlace.test(text) &&
    isClosed(text)
  );
}

export function isWritableValue(value: unknown): value is string {
  return typeof value === "string" && isWritable(value);
}

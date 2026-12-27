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

const startOfNumber = /^[+-]?\.?\d/;

const escapeAtEnd = /(?<!\\)(?:\\\\)*\\$/;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

const kindOf: Readonly<Record<string, TokenKind>> = {
  "(": "open",
  "[": "open",
  "{": "open",
  ")": "close",
  "]": "close",
  "}": "close",
  ";": "semicolon",
  ":": "colon",
};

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
  | "open"
  | "close"
  | "semicolon"
  | "colon"
  | "other";

type Token = {
  readonly kind: TokenKind;
  readonly start: number;
  readonly end: number;
  readonly text: string;
  readonly name?: string;
  readonly open: boolean;
};

function isNameStart(character: string): boolean {
  return /[a-z_\0]/i.test(character) || character.charCodeAt(0) >= 0x80;
}

function isName(character: string): boolean {
  return isNameStart(character) || /[0-9-]/.test(character);
}

function isValidEscape(text: string, at: number): boolean {
  return text[at] === "\\" && !lineBreaks.includes(text.charAt(at + 1));
}

function afterWhitespace(text: string, at: number): number {
  let end = at;
  while (whitespace.includes(text.charAt(end))) end += 1;
  return end;
}

function hexDecoded(hex: string): string {
  const code = Number.parseInt(hex, 16);
  if (code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return replacement;
  return String.fromCodePoint(code);
}

function afterHexWhitespace(text: string, at: number): number {
  if (text[at] === "\r" && text[at + 1] === "\n") return at + 2;
  if (whitespace.includes(text.charAt(at))) return at + 1;
  return at;
}

function afterHexEscape(
  text: string,
  at: number,
): { readonly end: number; readonly decoded: string } {
  let end = at + 1;
  let hex = "";
  while (hex.length < 6 && hexDigit.test(text.charAt(end))) {
    hex += text[end];
    end += 1;
  }
  return { end: afterHexWhitespace(text, end), decoded: hexDecoded(hex) };
}

function afterEscape(text: string, at: number): { readonly end: number; readonly decoded: string } {
  const next = at + 1;
  if (hexDigit.test(text.charAt(next))) return afterHexEscape(text, at);
  return { end: next + 1, decoded: text[next] ?? replacement };
}

function afterName(text: string, at: number): { readonly end: number; readonly decoded: string } {
  let end = at;
  let decoded = "";
  while (end < text.length) {
    const character = text.charAt(end);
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
  const character = text.charAt(at);
  if (isNameStart(character) || isValidEscape(text, at)) return true;
  if (character !== "-") return false;
  const next = text.charAt(at + 1);
  return next === "-" || isNameStart(next) || isValidEscape(text, at + 1);
}

function startsHash(text: string, at: number): boolean {
  if (text[at] !== "#") return false;
  const next = text.charAt(at + 1);
  return isName(next) || isValidEscape(text, at + 1);
}

function token(kind: TokenKind, text: string, start: number, end: number, open = false): Token {
  return { kind, start, end, text: text.slice(start, end), open };
}

function afterStringEscape(text: string, at: number): number {
  return lineBreaks.includes(text.charAt(at + 1))
    ? afterHexWhitespace(text, at + 1)
    : afterEscape(text, at).end;
}

function scanString(text: string, at: number): Token {
  let end = at + 1;
  while (end < text.length) {
    const character = text.charAt(end);
    if (character === text[at]) return token("string", text, at, end + 1);
    if (lineBreaks.includes(character)) return token("bad-string", text, at, end, true);
    end = character === "\\" ? afterStringEscape(text, end) : end + 1;
  }
  return token("string", text, at, text.length, true);
}

function isBadInUrl(character: string): boolean {
  const code = character.charCodeAt(0);
  return ["(", "\\", ...quotes].includes(character) || code <= 0x1f || code === 0x7f;
}

function scanUrl(text: string, at: number, start: number): Token {
  let end = afterWhitespace(text, start);
  let kind: "url" | "bad-url" = "url";
  while (end < text.length) {
    const character = text.charAt(end);
    if (character === ")") return token(kind, text, at, end + 1);
    if (isValidEscape(text, end)) end = afterEscape(text, end).end;
    else if (whitespace.includes(character)) {
      end = afterWhitespace(text, end);
      if (text[end] !== ")") kind = "bad-url";
    } else {
      if (isBadInUrl(character)) kind = "bad-url";
      end += 1;
    }
  }
  return token(kind, text, at, text.length, true);
}

function scanComment(text: string, at: number): Token {
  const close = text.indexOf("*/", at + 2);
  if (close === -1) return token("comment", text, at, text.length, true);
  return token("comment", text, at, close + 2);
}

function scanIdentOrUrl(text: string, at: number): Token {
  const { end, decoded: name } = afterName(text, at);
  const opensUrl = name.toLowerCase() === "url" && text[end] === "(";
  return opensUrl && !quotes.includes(text.charAt(afterWhitespace(text, end + 1)))
    ? scanUrl(text, at, end + 1)
    : { ...token("ident", text, at, end), name };
}

function scanNumber(text: string, at: number): Token | undefined {
  const digits = startOfNumber.exec(text.slice(at))?.[0];
  if (digits === undefined) return undefined;
  const end = at + digits.length;
  return token("other", text, at, startsIdent(text, end) ? afterName(text, end).end : end);
}

function nextToken(text: string, at: number): Token {
  const character = text.charAt(at);
  if (whitespace.includes(character)) {
    return token("whitespace", text, at, afterWhitespace(text, at));
  }
  if (text.startsWith("/*", at)) return scanComment(text, at);
  if (text.startsWith(commentOpenOfHtml, at)) {
    return token("other", text, at, at + commentOpenOfHtml.length);
  }
  if (quotes.includes(character)) return scanString(text, at);
  const number = scanNumber(text, at);
  if (number !== undefined) return number;
  if (startsIdent(text, at)) return scanIdentOrUrl(text, at);
  if (startsHash(text, at)) return token("other", text, at, afterName(text, at + 1).end);
  if (character === "@" && startsIdent(text, at + 1)) {
    return token("other", text, at, afterName(text, at + 1).end);
  }
  return token(kindOf[character] ?? "other", text, at, at + 1);
}

function scan(text: string): Token[] {
  const tokens: Token[] = [];
  for (let at = 0; at < text.length; at = tokens.at(-1)?.end ?? text.length) {
    tokens.push(nextToken(text, at));
  }
  return tokens;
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
  return !each.open && each.kind !== "bad-url";
}

function isFiller({ kind }: Token): boolean {
  return kind === "whitespace" || kind === "comment";
}

function isClosed(text: string): boolean {
  const tokens = scan(text);
  return bracketsMatch(tokens) && tokens.every(tokenIsClosed);
}

const tokensThatHoldAnyCharacter: ReadonlySet<TokenKind> = new Set(["string", "url"]);

function endsADeclaration(text: string): boolean {
  if (!characterThatEndsADeclaration.test(text)) return false;
  if (escapeAtEnd.test(text) || !isClosed(text)) return true;
  return scan(text).some(
    ({ kind, text: written }) =>
      written === "\\" ||
      (!tokensThatHoldAnyCharacter.has(kind) && characterThatEndsADeclaration.test(written)),
  );
}

const wholeUrls = ["url", "ident open string close"];

function isOneUrl(text: string): boolean {
  const tokens = scan(text);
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

function closerOfOpen({ kind, text, open }: Token): string {
  if (!open || kind === "bad-string") return "";
  if (kind === "comment") return "*/";
  return kind === "string" ? text.slice(0, 1) : ")";
}

export function writtenStyle(text: string): string {
  const kept = escapeAtEnd.test(text) ? text.slice(0, -1) : text;
  const tokens = scan(kept);
  const open: string[] = [];
  for (const each of tokens) afterBracket(open, each);
  return kept + tokens.map(closerOfOpen).join("") + open.toReversed().join("");
}

function trimmed(text: string): string {
  const inner = text.trim();
  return escapeAtEnd.test(inner) ? text.trimStart().slice(0, inner.length + 1) : inner;
}

function isBlank(value: string): boolean {
  return scan(value).every(isFiller);
}

function withoutImportant(value: string): string {
  const [bang, last] = scan(value)
    .filter((each) => !isFiller(each))
    .slice(-2);
  return bang?.text === "!" && last?.name?.toLowerCase() === "important"
    ? trimmed(value.slice(0, bang.start))
    : value;
}

function afterBracket(open: string[], each: Token): void {
  if (each.kind === "open") open.push(closerOf[each.text] ?? "");
  else if (open.at(-1) === each.text) open.pop();
}

export function mapWords(text: string, write: (word: string) => string): string {
  const open: string[] = [];
  let mapped = "";
  let word = "";
  const writeWord = () => {
    if (word !== "") mapped += write(word);
    word = "";
  };
  for (const each of scan(text)) {
    afterBracket(open, each);
    if (open.length === 0 && (each.kind === "whitespace" || each.text === ",")) {
      writeWord();
      mapped += each.kind === "whitespace" ? " " : ",";
    } else word += each.text;
  }
  writeWord();
  return trimmed(mapped);
}

function groupsOf(tokens: readonly Token[]): Token[][] {
  const groups: Token[][] = [[]];
  const open: string[] = [];
  for (const each of tokens) {
    afterBracket(open, each);
    if (each.kind === "semicolon" && open.length === 0) groups.push([]);
    else groups.at(-1)?.push(each);
  }
  return groups;
}

function declarationOf(
  text: string,
  group: readonly Token[],
): readonly [property: string, value: string] | undefined {
  const colon = group.findIndex((each) => each.kind === "colon");
  const [ident, ...others] = group.slice(0, colon).filter((each) => !isFiller(each));
  if (colon === -1 || ident?.name === undefined || others.length > 0) return undefined;
  const written = withoutImportant(trimmed(text.slice(group[colon]?.end, group.at(-1)?.end)));
  const value = isBlank(written) ? "" : written;
  return value !== "" || ident.name.startsWith("--") ? [ident.name, value] : undefined;
}

export function declarationsIn(text: string): (readonly [property: string, value: string])[] {
  return groupsOf(scan(text)).flatMap((group) => {
    const isDropped = group.some((each) => each.kind === "bad-string");
    const declaration = isDropped ? undefined : declarationOf(text, group);
    return declaration === undefined ? [] : [declaration];
  });
}

export function withoutImportantOn(property: string, text: string): string {
  let written = "";
  let at = 0;
  for (const group of groupsOf(scan(text))) {
    const [name, value] = declarationOf(text, group) ?? [];
    if (name?.toLowerCase() !== property) continue;
    written += `${text.slice(at, group[0]?.start)}${property}:${value}`;
    at = group.at(-1)?.end ?? at;
  }
  return written + text.slice(at);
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

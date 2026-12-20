export const characterThatEndsADeclaration = /[;{}]/;

export function declarable<V>(value: V | null | undefined): V | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return value;
  return value.trim() === "" || characterThatEndsADeclaration.test(value) ? undefined : value;
}

export function booleanAttribute(value: boolean | "" | null | undefined): boolean {
  return value === true || value === "";
}

const characterThatLeavesItsPlace = /[<!\\\0]|\/\*/;

const quotes = ['"', "'"];

const lineBreaks = ["\n", "\r", "\f"];

const whitespace = [" ", "\t", ...lineBreaks];

const hexDigit = /[0-9a-f]/i;

const closerOf: Readonly<Record<string, string>> = { "(": ")", "[": "]", "{": "}" };

const replacement = "\uFFFD";

type TokenKind =
  | "whitespace"
  | "comment"
  | "string"
  | "bad-string"
  | "url"
  | "bad-url"
  | "ident"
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
  return /[a-z_]/i.test(character) || character.charCodeAt(0) >= 0x80;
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

function afterEscape(text: string, at: number): { readonly end: number; readonly decoded: string } {
  let end = at + 1;
  if (end >= text.length) return { end, decoded: replacement };
  if (hexDigit.test(text[end] ?? "")) {
    let hex = "";
    while (hex.length < 6 && hexDigit.test(text[end] ?? "")) {
      hex += text[end];
      end += 1;
    }
    if (text[end] === "\r" && text[end + 1] === "\n") end += 2;
    else if (whitespace.includes(text[end] ?? "")) end += 1;
    const code = Number.parseInt(hex, 16);
    const decoded =
      code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)
        ? replacement
        : String.fromCodePoint(code);
    return { end, decoded };
  }
  return { end: end + 1, decoded: text[end] ?? replacement };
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

function scanString(text: string, at: number): Token {
  const quote = text[at] ?? "";
  let end = at + 1;
  let decoded = "";
  while (end < text.length) {
    const character = text[end] ?? "";
    if (character === quote) {
      return token("string", text, at, end + 1, decoded, false);
    }
    if (lineBreaks.includes(character)) {
      return token("bad-string", text, at, end, decoded, true);
    }
    if (character === "\\" && text[end + 1] === "\r" && text[end + 2] === "\n") {
      end += 3;
    } else if (character === "\\" && lineBreaks.includes(text[end + 1] ?? "")) {
      end += 2;
    } else if (character === "\\" && end + 1 >= text.length) {
      end += 1;
    } else if (
      isValidEscape(text, end) ||
      (character === "\\" && hexDigit.test(text[end + 1] ?? ""))
    ) {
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

function scanUrl(text: string, at: number): Token {
  let end = afterWhitespace(text, at);
  let decoded = "";
  let bad = false;
  while (end < text.length) {
    const character = text[end] ?? "";
    if (character === ")") {
      return token(bad ? "bad-url" : "url", text, at, end + 1, decoded, false);
    }
    if (!bad && whitespace.includes(character)) {
      const closing = afterWhitespace(text, end);
      if (text[closing] === ")") {
        return token("url", text, at, closing + 1, decoded, false);
      }
      if (closing >= text.length) {
        return token("url", text, at, text.length, decoded, true);
      }
      bad = true;
      end = closing;
      continue;
    }
    if (!bad && (quotes.includes(character) || character === "(" || isNonPrintable(character))) {
      bad = true;
      end += 1;
      continue;
    }
    if (character === "\\" && isValidEscape(text, end)) {
      const escaped = afterEscape(text, end);
      decoded += escaped.decoded;
      end = escaped.end;
    } else {
      decoded += character;
      end += 1;
    }
  }
  return token(bad ? "bad-url" : "url", text, at, text.length, decoded, true);
}

function scanComment(text: string, at: number): Token {
  const close = text.indexOf("*/", at + 2);
  if (close === -1) return token("comment", text, at, text.length, "", true);
  return token("comment", text, at, close + 2, "", false);
}

function scan(text: string): Scan {
  const tokens: Token[] = [];
  const open: string[] = [];
  let at = 0;
  while (at < text.length) {
    const start = at;
    const character = text[at] ?? "";
    if (whitespace.includes(character)) {
      at = afterWhitespace(text, at);
      tokens.push(token("whitespace", text, start, at, text.slice(start, at), false));
      continue;
    }
    if (character === "/" && text[at + 1] === "*") {
      const comment = scanComment(text, at);
      tokens.push(comment);
      at = comment.end;
      continue;
    }
    if (quotes.includes(character)) {
      const quoted = scanString(text, at);
      tokens.push(quoted);
      at = quoted.end;
      continue;
    }
    if (startsIdent(text, at)) {
      const name = afterName(text, at);
      if (name.decoded.toLowerCase() === "url" && text[name.end] === "(") {
        const quoted = afterWhitespace(text, name.end + 1);
        if (!quotes.includes(text[quoted] ?? "")) {
          const url = scanUrl(text, name.end + 1);
          tokens.push({
            kind: url.kind,
            start,
            end: url.end,
            text: text.slice(start, url.end),
            decoded: url.decoded,
            open: url.open,
          });
          at = url.end;
          continue;
        }
      }
      tokens.push(token("ident", text, start, name.end, name.decoded, false));
      at = name.end;
      continue;
    }
    if (startsHash(text, at)) {
      const name = afterName(text, at + 1);
      tokens.push(token("hash", text, start, name.end, name.decoded, false));
      at = name.end;
      continue;
    }
    if (character === "@" && startsIdent(text, at + 1)) {
      const name = afterName(text, at + 1);
      tokens.push(token("ident", text, start, name.end, name.decoded, false));
      at = name.end;
      continue;
    }
    if (character === "\\") {
      if (isValidEscape(text, at)) {
        const escaped = afterEscape(text, at);
        tokens.push(token("delim", text, start, escaped.end, escaped.decoded, false));
        at = escaped.end;
      } else {
        tokens.push(token("delim", text, start, at + 1, character, false));
        at += 1;
      }
      continue;
    }
    if (Object.hasOwn(closerOf, character)) {
      open.push(closerOf[character] ?? "");
      tokens.push(token("open", text, start, at + 1, character, false));
      at += 1;
      continue;
    }
    if (Object.values(closerOf).includes(character)) {
      if (open.at(-1) === character) open.pop();
      tokens.push(token("close", text, start, at + 1, character, false));
      at += 1;
      continue;
    }
    if (character === ";") {
      tokens.push(token("semicolon", text, start, at + 1, character, false));
      at += 1;
      continue;
    }
    if (character === ":") {
      tokens.push(token("colon", text, start, at + 1, character, false));
      at += 1;
      continue;
    }
    tokens.push(token("delim", text, start, at + 1, character, false));
    at += 1;
  }
  return { tokens, open };
}

function isClosed(text: string): boolean {
  const scanned = scan(text);
  return scanned.open.length === 0 && scanned.tokens.every((each) => !each.open);
}

function trailingBackslash(text: string): boolean {
  let count = 0;
  for (let at = text.length - 1; at >= 0 && text[at] === "\\"; at -= 1) count += 1;
  return count % 2 === 1;
}

export function writtenStyle(text: string): string {
  const kept = trailingBackslash(text) ? text.slice(0, -1) : text;
  const scanned = scan(kept);
  let written = kept;
  for (const each of scanned.tokens) {
    if (!each.open) continue;
    if (each.kind === "comment") written += "*/";
    else if (each.kind === "string") written += each.text[0] ?? "";
    else if (each.kind === "url" || each.kind === "bad-url") written += ")";
  }
  return written + [...scanned.open].reverse().join("");
}

const escapeAtEnd = /(?<!\\)(?:\\\\)*\\$/;

function trimmed(text: string): string {
  const inner = text.trim();
  return escapeAtEnd.test(inner) ? text.trimStart().slice(0, inner.length + 1) : inner;
}

function decodedName(text: string): string {
  let decoded = "";
  let at = 0;
  while (at < text.length) {
    if (text[at] === "\\" && (isValidEscape(text, at) || hexDigit.test(text[at + 1] ?? ""))) {
      const escaped = afterEscape(text, at);
      decoded += escaped.decoded;
      at = escaped.end;
    } else {
      decoded += text[at] ?? "";
      at += 1;
    }
  }
  return decoded;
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
    last.decoded.toLowerCase() === "important" &&
    bang?.kind === "delim" &&
    bang.text === "!"
  ) {
    return trimmed(value.slice(0, bang.start));
  }
  return value;
}

function colonAt(tokens: readonly Token[]): number {
  let depth = 0;
  for (const [index, each] of tokens.entries()) {
    if (each.kind === "open") depth += 1;
    else if (each.kind === "close" && depth > 0) depth -= 1;
    else if (each.kind === "colon" && depth === 0) return index;
  }
  return -1;
}

export function declarationsIn(text: string): (readonly [property: string, value: string])[] {
  const scanned = scan(text);
  const groups: Token[][] = [[]];
  const dropped = new Set<number>();
  let depth = 0;
  for (const each of scanned.tokens) {
    if (each.kind === "semicolon" && depth === 0) {
      groups.push([]);
      continue;
    }
    if (each.kind === "open") depth += 1;
    else if (each.kind === "close" && depth > 0) depth -= 1;
    if (each.kind === "bad-string") dropped.add(groups.length - 1);
    groups[groups.length - 1]?.push(each);
  }
  return groups.flatMap((group, index): (readonly [string, string])[] => {
    if (dropped.has(index) || group.length === 0) return [];
    const kept = group.filter((each) => each.kind !== "comment");
    const colon = colonAt(kept);
    if (colon === -1) return [];
    const start = kept[0]?.start ?? 0;
    const colonStart = kept[colon]?.start ?? start;
    const end = kept.at(-1)?.end ?? colonStart;
    const property = decodedName(trimmed(text.slice(start, colonStart)));
    const value = withoutImportant(trimmed(text.slice(colonStart + 1, end)));
    const valued = value !== "" || property.startsWith("--");
    return property === "" || !valued ? [] : [[property, value]];
  });
}

export function isWritable(text: string): boolean {
  return (
    declarable(text) !== undefined && !characterThatLeavesItsPlace.test(text) && isClosed(text)
  );
}

export function isWritableValue(value: unknown): value is string {
  return typeof value === "string" && isWritable(value);
}

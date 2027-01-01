import type { MaskFormatOptions, MaskPattern, MaskTokens } from "#/src/types.ts";

type LiteralSlot = { readonly kind: "literal"; readonly char: string; readonly optional: boolean };

type TokenSlot = { readonly kind: "token"; readonly pattern: RegExp; readonly optional: boolean };

type MaskSlot = LiteralSlot | TokenSlot;

export type MaskSlots = readonly MaskSlot[];

export type MaskLayout = { readonly slots: MaskSlots; readonly slotChar: string };

const defaultSlotChar = "_";

function defaultTokens(): Readonly<Partial<MaskTokens>> {
  return {
    "9": /[0-9]/,
    a: /[A-Za-z]/,
    A: /[A-Z]/,
    "*": /[A-Za-z0-9]/,
    "#": /[+\-0-9]/,
  };
}

function slotsOf(mask: MaskPattern, tokenFor: (char: string) => RegExp | undefined): MaskSlots {
  if (typeof mask !== "string") {
    return mask.flatMap((item): MaskSlot[] =>
      typeof item === "string"
        ? item.split("").map((char) => ({ kind: "literal", char, optional: false }))
        : [{ kind: "token", pattern: item, optional: false }],
    );
  }
  const slots: MaskSlot[] = [];
  const reading = { escaped: false, optional: false };
  for (const [index, char] of mask.split("").entries()) {
    const pattern = tokenFor(char);
    if (reading.escaped) {
      reading.escaped = false;
      slots.push({ kind: "literal", char, optional: reading.optional });
    } else if (char === "\\" && index + 1 < mask.length) {
      reading.escaped = true;
    } else if (char === "?") {
      reading.optional = true;
    } else if (pattern) {
      slots.push({ kind: "token", pattern, optional: reading.optional });
    } else {
      slots.push({ kind: "literal", char, optional: reading.optional });
    }
  }
  return slots;
}

export function layoutFor(options: MaskFormatOptions, raw: string): MaskLayout {
  const changed = options.modify?.(raw);
  const defaults = defaultTokens();
  const slotChar = [changed?.slotChar, options.slotChar].find((char) => char !== undefined);
  return {
    slots: slotsOf(changed?.mask ?? options.mask, (char) =>
      [changed?.tokens, options.tokens, defaults]
        .map((tokens) => tokens?.[char])
        .find((pattern) => pattern?.source !== undefined),
    ),
    slotChar: slotChar === undefined ? defaultSlotChar : (slotChar ?? ""),
  };
}

function takes(slot: TokenSlot, char: string): boolean {
  return char.search(slot.pattern) !== -1;
}

/** The first slot from `from` on that takes `char`, or the number of slots when none does. */
function slotTaking(slots: MaskSlots, from: number, char: string): number {
  const found = slots.findIndex(
    (slot, index) => index >= from && slot.kind === "token" && takes(slot, char),
  );
  return found === -1 ? slots.length : found;
}

export function firstToken(slots: MaskSlots, from = 0): number {
  const found = slots.findIndex((slot, index) => index >= from && slot.kind === "token");
  return found === -1 ? slots.length : found;
}

export function lastToken(slots: MaskSlots, from: number): number {
  return slots.findLastIndex((slot, index) => index <= from && slot.kind === "token");
}

/** The value in its mask, up to the first slot after it. `""` is a slot that the value passed over. */
type MaskCells = readonly string[];

type PlacedChar = { readonly char: string; readonly slot: number };

/** Characters that go in one after the other, each into the next slot from `from` on that takes it. */
export function placedIn(slots: MaskSlots, chars: string, from = 0): readonly PlacedChar[] {
  const placed: PlacedChar[] = [];
  for (const char of chars.split("")) {
    const last = placed.at(-1);
    const slot = slotTaking(slots, last ? last.slot + 1 : from, char);
    if (slot < slots.length) placed.push({ char, slot });
  }
  return placed;
}

export function afterLast(placed: readonly PlacedChar[], from = 0): number {
  const last = placed.at(-1);
  return last ? last.slot + 1 : from;
}

export function cellsOf(raw: string, slots: MaskSlots): MaskCells {
  const placed = placedIn(slots, raw);
  const chars = new Map(placed.map(({ char, slot }) => [slot, char]));
  return slots
    .slice(0, firstToken(slots, afterLast(placed)))
    .map((slot, index) => (slot.kind === "literal" ? slot.char : (chars.get(index) ?? "")));
}

function takesAt(slots: MaskSlots, position: number, char: string): boolean {
  const slot = slots.at(position);
  return slot?.kind === "token" && char !== "" && takes(slot, char);
}

export function charsIn(cells: MaskCells, slots: MaskSlots): readonly PlacedChar[] {
  return cells
    .map((char, slot) => ({ char, slot }))
    .filter(({ char, slot }) => takesAt(slots, slot, char));
}

export function textFrom(placed: readonly PlacedChar[]): string {
  return placed.map(({ char }) => char).join("");
}

/**
 * Where the characters behind an edit go. One that the edit pushed on goes to the next slot, or is
 * dropped when that slot refuses it. Any other goes to the first slot from `from` on that takes it.
 */
export function movedBehind(
  slots: MaskSlots,
  behind: readonly PlacedChar[],
  from: number,
): readonly PlacedChar[] {
  const moved: PlacedChar[] = [];
  for (const { char, slot } of behind) {
    const target = afterLast(moved, from);
    const next = slot >= target ? slotTaking(slots, target, char) : firstToken(slots, target);
    if (takesAt(slots, next, char)) moved.push({ char, slot: next });
  }
  return moved;
}

export function isFilled(cells: MaskCells, slots: MaskSlots): boolean {
  return slots.every(
    (slot, index) =>
      slot.kind === "literal" || slot.optional || takesAt(slots, index, cells[index] ?? ""),
  );
}

function emptySlotAt(position: number, slotChar: string): string {
  return slotChar.length > 1 ? slotChar.charAt(position) || defaultSlotChar : slotChar;
}

function passedSlotAt(position: number, slotChar: string): string {
  return emptySlotAt(position, slotChar) || " ";
}

export function textOf(cells: MaskCells, slotChar: string): string {
  return cells.map((char, index) => char || passedSlotAt(index, slotChar)).join("");
}

type MaskCellsInLayout = MaskLayout & { readonly cells: MaskCells };

export function withSlotsShown(value: MaskCellsInLayout): string {
  const rest = value.slots
    .map((slot, index) =>
      slot.kind === "literal" ? slot.char : emptySlotAt(index, value.slotChar),
    )
    .slice(value.cells.length);
  const hidden = rest.indexOf("");
  return (
    textOf(value.cells, value.slotChar) + rest.slice(0, hidden === -1 ? undefined : hidden).join("")
  );
}

export function withSlotsHidden(value: MaskCellsInLayout): string {
  const last = charsIn(value.cells, value.slots).at(-1);
  if (last === undefined) return "";
  const optional = value.slots.findIndex((slot) => slot.optional);
  return textOf(
    last.slot < optional ? value.cells.slice(0, optional) : value.cells,
    value.slotChar,
  );
}

/** A character of a text, and what `transform` makes of it. */
type ReadChar = { readonly char: string; readonly taken: readonly string[] };

export function charsRead(
  text: string,
  options: Pick<MaskFormatOptions, "transform">,
): readonly ReadChar[] {
  return text.split("").map((char) => ({
    char,
    taken: (options.transform ? options.transform(char) : char).split(""),
  }));
}

/** What a text brings: the characters for the slots, and those that found no slot left. */
type MaskReading = { readonly placed: string; readonly unplaced: string };

/**
 * Which characters of a text are literals of the mask. A slot may take a literal's character too, as
 * the `91` of `+91 (999)`. Such literals are read only all together: always for `all`, and only next
 * to another literal in the text for `anchored`.
 */
type LiteralReading = "none" | "anchored" | "all";

function isLiteralAt(slots: MaskSlots, position: number, char: string | undefined): boolean {
  const slot = slots.at(position);
  return slot?.kind === "literal" && slot.char === char;
}

function isTakenBy(slots: MaskSlots, read: ReadChar): boolean {
  return read.taken.some((char) => slotTaking(slots, 0, char) < slots.length);
}

function isSharedLiteral(slots: MaskSlots, position: number): boolean {
  const slot = slots.at(position);
  return slot?.kind === "literal" && slotTaking(slots, 0, slot.char) < slots.length;
}

function startsRun(slots: MaskSlots, position: number): boolean {
  return !isSharedLiteral(slots, position) || !isSharedLiteral(slots, position - 1);
}

function runEnd(slots: MaskSlots, start: number): number {
  const other = slots.findIndex((_slot, slot) => slot > start && !isSharedLiteral(slots, slot));
  return other === -1 ? slots.length : other;
}

type LiteralRun = { readonly start: number; readonly end: number };
type LiteralPlace = {
  readonly from: number;
  readonly before: number;
  readonly afterLiteral: boolean;
};

function literalRunIn(
  text: readonly ReadChar[],
  slots: MaskSlots,
  place: LiteralPlace,
  literals: LiteralReading,
): LiteralRun | undefined {
  const read = text.at(0);
  if (literals === "none" || read === undefined) return undefined;
  const start = slots.findIndex(
    (_slot, slot) =>
      slot >= place.from &&
      slot < place.before &&
      isLiteralAt(slots, slot, read.char) &&
      (slot === place.from || startsRun(slots, slot)),
  );
  if (start === -1) return undefined;
  if (!isTakenBy(slots, read)) return { start, end: start + 1 };
  const end = runEnd(slots, start);
  const isWhole = slots
    .slice(start, end)
    .every((_slot, index) => isLiteralAt(slots, start + index, text[index]?.char));
  const isBesideLiteral = isLiteralAt(slots, end, text[end - start]?.char);
  return isWhole &&
    (literals === "all" || isBesideLiteral || (place.afterLiteral && start === place.from))
    ? { start, end }
    : undefined;
}

function readText(
  text: readonly ReadChar[],
  layout: MaskLayout,
  from: number,
  literals: LiteralReading,
): MaskReading {
  const reading = { placed: "", unplaced: "", at: from, afterLiteral: false, readTo: 0 };
  for (const [index, read] of text.entries()) {
    if (index < reading.readTo) continue;
    const empty = firstToken(layout.slots, reading.at);
    const place = { from: reading.at, before: empty, afterLiteral: reading.afterLiteral };
    const ahead = text.slice(index, index + layout.slots.length + 1);
    const run = literalRunIn(ahead, layout.slots, place, literals);
    reading.afterLiteral = run !== undefined;
    if (run) {
      reading.at = run.end;
      reading.readTo = index + run.end - run.start;
      continue;
    }
    reading.at = empty;
    for (const char of read.taken) {
      const next = firstToken(layout.slots, reading.at);
      const slot = slotTaking(layout.slots, next, char);
      if (slot !== next && read.char === passedSlotAt(next, layout.slotChar)) {
        reading.at = next + 1;
      } else if (slot < layout.slots.length) {
        reading.placed += char;
        reading.at = slot + 1;
      } else if (slotTaking(layout.slots, 0, char) < layout.slots.length) {
        reading.unplaced += char;
      }
    }
  }
  return reading;
}

/**
 * `all` when more characters of the text fit a slot than slots are left, and `anchored` when it
 * brings a literal that no slot takes.
 */
function literalsIn(text: readonly ReadChar[], slots: MaskSlots, from: number): LiteralReading {
  const slotsLeft = slots.filter((slot, index) => index >= from && slot.kind === "token").length;
  if (text.filter((read) => isTakenBy(slots, read)).length > slotsLeft) return "all";
  const bringsLiteral = text.some(
    (read) =>
      !isTakenBy(slots, read) && slots.some((_slot, slot) => isLiteralAt(slots, slot, read.char)),
  );
  return bringsLiteral ? "anchored" : "none";
}

/** Reads what a user puts in at a slot, typed or pasted, with the literals of the mask or without. */
export function readInserted(
  text: readonly ReadChar[],
  layout: MaskLayout,
  from: number,
): MaskReading {
  const literals = literalsIn(text, layout.slots, from);
  return readText(
    text,
    layout,
    literals === "none" ? from : lastToken(layout.slots, from - 1) + 1,
    literals,
  );
}

const layoutPasses = 4;

function sameSlot(slot: MaskSlot, other: MaskSlot | undefined): boolean {
  if (slot.optional !== other?.optional) return false;
  if (slot.kind === "literal") return other.kind === "literal" && slot.char === other.char;
  return other.kind === "token" && String(slot.pattern) === String(other.pattern);
}

function sameSlots(slots: MaskSlots, others: MaskSlots): boolean {
  return slots.length === others.length && slots.every((slot, at) => sameSlot(slot, others[at]));
}

/**
 * What `read` gives by the mask of the value it gives, read again, at most `layoutPasses` times, while
 * that value has another mask. `wanted`, the value with what found no slot, picks the mask after the
 * first reading, so a longer mask gets the characters that the first one had no slot for.
 */
export function readSettled<
  T extends { readonly raw: string; readonly wanted: string } | undefined,
>(
  layoutOf: (raw: string) => MaskLayout,
  slots: MaskSlots,
  read: (slots: MaskSlots) => T,
  pass = 1,
): T {
  const result = read(slots);
  if (result === undefined || pass === layoutPasses) return result;
  const next = (pass === 1 ? [result.wanted, result.raw] : [result.raw])
    .map((raw) => layoutOf(raw).slots)
    .find((others) => !sameSlots(others, slots));
  return next === undefined ? result : readSettled(layoutOf, next, read, pass + 1);
}

export type MaskedValue = MaskCellsInLayout & { readonly raw: string };

export function maskedValue(raw: string, layoutOf: (raw: string) => MaskLayout): MaskedValue {
  const value = readSettled(layoutOf, layoutOf(raw).slots, (slots: MaskSlots) => {
    const cells = cellsOf(raw, slots);
    const fitting = textFrom(charsIn(cells, slots));
    return { raw: fitting, wanted: fitting, slots, cells };
  });
  return { ...value, slotChar: layoutOf(value.raw).slotChar };
}

export function rawTransformed(raw: string, options: Pick<MaskFormatOptions, "transform">): string {
  return charsRead(raw, options)
    .flatMap(({ taken }) => taken)
    .join("");
}

export function layoutReading(options: MaskFormatOptions, masked: string): MaskLayout {
  const reading = readText(charsRead(masked, options), layoutFor(options, ""), 0, "all");
  return layoutFor(options, reading.placed + reading.unplaced);
}

function isOptionalLiteral(slot: MaskSlot | undefined): boolean {
  return slot?.kind === "literal" && slot.optional;
}

function opensOptionalPart(slots: MaskSlots, index: number): boolean {
  return isOptionalLiteral(slots[index]) && !isOptionalLiteral(slots[index - 1]);
}

export function patternOf(slots: MaskSlots, grouped: boolean): string {
  const parts = slots.map((slot, index) => {
    if (slot.kind === "literal") {
      const char = slot.char.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      return opensOptionalPart(slots, index) ? `(?:${char}` : char;
    }
    const { source } = slot.pattern;
    if (grouped) return `(${source})${slot.optional ? "?" : ""}`;
    if (slot.optional) return `(?:${source})?`;
    return source.includes("|") ? `(?:${source})` : source;
  });
  const opened = slots.filter((_slot, index) => opensOptionalPart(slots, index));
  return parts.join("") + ")?".repeat(opened.length);
}

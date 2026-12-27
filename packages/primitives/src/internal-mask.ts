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
    slots: slotsOf(
      changed?.mask ?? options.mask,
      (char) => changed?.tokens?.[char] ?? options.tokens?.[char] ?? defaults[char],
    ),
    slotChar: slotChar === undefined ? defaultSlotChar : (slotChar ?? ""),
  };
}

function takes(slot: TokenSlot, char: string): boolean {
  return char.search(slot.pattern) !== -1;
}

/** The slot at or after `from` that takes `char`, past those that do not. */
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
export type MaskCells = readonly string[];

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
  const slot = slots[position];
  return slot?.kind === "token" && char !== "" && takes(slot, char);
}

/** The characters that stand in a slot which takes them. */
export function charsIn(cells: MaskCells, slots: MaskSlots): readonly PlacedChar[] {
  return cells
    .map((char, slot) => ({ char, slot }))
    .filter(({ char, slot }) => takesAt(slots, slot, char));
}

export function textFrom(placed: readonly PlacedChar[]): string {
  return placed.map(({ char }) => char).join("");
}

/** What is left behind an edit goes on to the next slot, or stays where it was if it can. */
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

/** The text of the cells. A slot passed over shows as an empty one, or as a space without one. */
export function textOf(cells: MaskCells, slotChar: string): string {
  return cells.map((char, index) => char || passedSlotAt(index, slotChar)).join("");
}

export function withSlotsShown(cells: MaskCells, layout: MaskLayout): string {
  const rest = layout.slots
    .map((slot, index) =>
      slot.kind === "literal" ? slot.char : emptySlotAt(index, layout.slotChar),
    )
    .slice(cells.length);
  const hidden = rest.indexOf("");
  return (
    textOf(cells, layout.slotChar) + rest.slice(0, hidden === -1 ? undefined : hidden).join("")
  );
}

export function withSlotsHidden(cells: MaskCells, layout: MaskLayout): string {
  const last = charsIn(cells, layout.slots).at(-1);
  if (last === undefined) return "";
  const optional = layout.slots.findIndex((slot) => slot.optional);
  return textOf(last.slot < optional ? cells.slice(0, optional) : cells, layout.slotChar);
}

/** A character of a text, and what `transform` makes of it. */
type ReadChar = { readonly char: string; readonly taken: readonly string[] };

export function charsRead(
  text: string,
  { transform }: Pick<MaskFormatOptions, "transform">,
): readonly ReadChar[] {
  return text.split("").map((char) => ({
    char,
    taken: (transform ? transform(char) : char).split(""),
  }));
}

/** What a text brings: the characters for the slots, and those that found no slot left. */
type MaskReading = { readonly placed: string; readonly unplaced: string };

function readText(
  text: readonly ReadChar[],
  { slots, slotChar }: MaskLayout,
  from: number,
  literals: boolean,
): MaskReading {
  const reading = { placed: "", unplaced: "", at: from };
  for (const read of text) {
    const empty = firstToken(slots, reading.at);
    const literal = slots
      .slice(reading.at, literals ? empty : reading.at)
      .findIndex((slot) => slot.kind === "literal" && slot.char === read.char);
    if (literal !== -1) {
      reading.at += literal + 1;
      continue;
    }
    reading.at = empty;
    for (const char of read.taken) {
      const next = firstToken(slots, reading.at);
      const slot = slotTaking(slots, next, char);
      if (slot !== next && read.char === passedSlotAt(next, slotChar)) {
        reading.at = next + 1;
      } else if (slot < slots.length) {
        reading.placed += char;
        reading.at = slot + 1;
      } else if (slotTaking(slots, 0, char) < slots.length) {
        reading.unplaced += char;
      }
    }
  }
  return reading;
}

/** Whether a text brings literals of the mask, or more characters than there are slots left. */
function isMaskedText(text: readonly ReadChar[], slots: MaskSlots, from: number): boolean {
  const taken = text.filter((read) =>
    read.taken.some((char) => slotTaking(slots, 0, char) < slots.length),
  );
  const isLiteral = (char: string) =>
    slots.some((slot) => slot.kind === "literal" && slot.char === char);
  return (
    text.some((read) => !taken.includes(read) && isLiteral(read.char)) ||
    taken.length > slots.filter((slot, index) => index >= from && slot.kind === "token").length
  );
}

/** Reads what a user puts in at a slot, typed or pasted, with the literals of the mask or without. */
export function readInserted(
  text: readonly ReadChar[],
  layout: MaskLayout,
  from: number,
): MaskReading {
  const literals = isMaskedText(text, layout.slots, from);
  return readText(text, layout, literals ? lastToken(layout.slots, from - 1) + 1 : from, literals);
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
 * What `read` gives by the mask of the value it gives, read again while that value has another mask.
 * `wanted`, the value with what found no slot, picks the mask after the first reading, so a longer
 * mask gets the characters that the first one had no slot for.
 */
export function readSettled<T extends { readonly raw: string; readonly wanted: string }>(
  layoutOf: (raw: string) => MaskLayout,
  slots: MaskSlots,
  read: (slots: MaskSlots) => T | undefined,
  pass = 1,
): T | undefined {
  const result = read(slots);
  if (result === undefined || pass === layoutPasses) return result;
  const wanted = pass === 1 ? layoutOf(result.wanted).slots : slots;
  const next = sameSlots(wanted, slots) ? layoutOf(result.raw).slots : wanted;
  return sameSlots(next, slots) ? result : readSettled(layoutOf, next, read, pass + 1);
}

export type MaskedValue = MaskLayout & { readonly raw: string; readonly cells: MaskCells };

export function maskedValue(raw: string, layoutOf: (raw: string) => MaskLayout): MaskedValue {
  const first = layoutOf(raw);
  const read = (slots: MaskSlots) => {
    const cells = cellsOf(raw, slots);
    const fitting = textFrom(charsIn(cells, slots));
    return { raw: fitting, wanted: fitting, slots, cells };
  };
  const value = readSettled(layoutOf, first.slots, read) ?? read(first.slots);
  return { ...value, slotChar: layoutOf(value.raw).slotChar };
}

export function rawTransformed(raw: string, options: Pick<MaskFormatOptions, "transform">): string {
  return options.transform ? raw.split("").map(options.transform).join("") : raw;
}

export function layoutReading(options: MaskFormatOptions, masked: string): MaskLayout {
  const reading = readText(charsRead(masked, options), layoutFor(options, ""), 0, true);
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

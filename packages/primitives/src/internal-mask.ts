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

export function firstToken(slots: MaskSlots, from = 0): number {
  const found = slots.findIndex((slot, index) => index >= from && slot.kind === "token");
  return found === -1 ? slots.length : found;
}

export function lastToken(slots: MaskSlots, from: number): number {
  return slots.findLastIndex((slot, index) => index <= from && slot.kind === "token");
}

export function takesAt(slots: MaskSlots, position: number, char: string): boolean {
  const slot = slots.at(position);
  return position < slots.length && slot?.kind === "token" && takes(slot, char);
}

export function tokensBefore(slots: MaskSlots, position: number): number {
  return slots.slice(0, position).filter(({ kind }) => kind === "token").length;
}

export function transformed(text: string, transform: MaskFormatOptions["transform"]): string {
  return transform ? text.split("").map(transform).join("") : text;
}

export function maskedOf(raw: string, slots: MaskSlots): string {
  const left = raw.split("");
  const masked: string[] = [];
  for (const slot of slots) {
    if (slot.kind === "literal") {
      masked.push(slot.char);
      continue;
    }
    const fitting = left.findIndex((char) => takes(slot, char));
    if (fitting === -1) break;
    masked.push(left[fitting]);
    left.splice(0, fitting + 1);
  }
  return masked.join("");
}

export function rawOf(masked: string, slots: MaskSlots): string {
  return masked
    .split("")
    .filter((_char, index) => slots[index]?.kind === "token")
    .join("");
}

export function rawFitting(raw: string, slots: MaskSlots): string {
  return rawOf(maskedOf(raw, slots), slots);
}

export function rawReadFrom(text: string, slots: MaskSlots): string {
  const left = text.split("");
  const raw: string[] = [];
  for (const slot of slots) {
    if (slot.kind === "literal") {
      if (left[0] === slot.char) left.shift();
      continue;
    }
    const fitting = left.findIndex((char) => takes(slot, char));
    if (fitting === -1) break;
    raw.push(left[fitting]);
    left.splice(0, fitting + 1);
  }
  return raw.join("");
}

export function isFilled(masked: string, slots: MaskSlots): boolean {
  return slots.every(
    (slot, index) =>
      slot.kind === "literal" ||
      slot.optional ||
      (index < masked.length && takes(slot, masked.charAt(index))),
  );
}

function emptySlotAt(position: number, slotChar: string): string {
  return slotChar.length > 1 ? slotChar.charAt(position) || defaultSlotChar : slotChar;
}

export function withSlotsShown(masked: string, layout: MaskLayout): string {
  const shown = layout.slots.map((slot, index) => {
    if (index < masked.length) return masked.charAt(index);
    return slot.kind === "literal" ? slot.char : emptySlotAt(index, layout.slotChar);
  });
  const hidden = shown.indexOf("");
  return shown.slice(0, hidden === -1 ? undefined : hidden).join("");
}

function isOptionalLiteral(slot: MaskSlot | undefined): boolean {
  return slot?.kind === "literal" && slot.optional;
}

export function withSlotsHidden(masked: string, slots: MaskSlots): string {
  if (masked.length === slots.length) return masked;
  const end = slots.findLastIndex(
    (slot, index) => index < masked.length && !isOptionalLiteral(slot),
  );
  return masked.slice(0, end + 1);
}

/** The layout for what `read` takes, picked again while the layout it gives takes more. */
export function settledLayout(
  layoutOf: (raw: string) => MaskLayout,
  read: (slots: MaskSlots) => string,
  slots: MaskSlots,
): MaskLayout {
  const raw = read(slots);
  const next = layoutOf(raw);
  return read(next.slots).length > raw.length ? settledLayout(layoutOf, read, next.slots) : next;
}

export function layoutReading(options: MaskFormatOptions, masked: string): MaskLayout {
  const layoutOf = (raw: string) => layoutFor(options, raw);
  return settledLayout(layoutOf, (slots) => rawReadFrom(masked, slots), layoutOf("").slots);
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

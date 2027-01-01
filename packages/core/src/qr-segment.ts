import type { QRVersion } from "#/src/qr-versions.ts";

type BitField = readonly [value: number, width: number];

export type QRSegment = {
  readonly header: (version: QRVersion) => readonly BitField[];
  readonly body: readonly BitField[];
};

type Mode = {
  readonly indicator: number;
  readonly countWidths: readonly [upTo9: number, upTo26: number, upTo40: number];
};

const numeric: Mode = { indicator: 0b0001, countWidths: [10, 12, 14] };
const alphanumeric: Mode = { indicator: 0b0010, countWidths: [9, 11, 13] };
const byte: Mode = { indicator: 0b0100, countWidths: [8, 16, 16] };

const alphanumericCharacters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
const digitsOnly = /^\d+$/;
const alphanumericOnly = /^[\dA-Z $%*+\-./:]+$/;

function segment(mode: Mode, count: number, body: readonly BitField[]): QRSegment {
  const [upTo9, upTo26, upTo40] = mode.countWidths;
  return {
    header: (version) => [
      [mode.indicator, 4],
      [count, version <= 9 ? upTo9 : version <= 26 ? upTo26 : upTo40],
    ],
    body,
  };
}

function digitField(digits: string): BitField {
  return [Number(digits), digits.length * 3 + 1];
}

function alphanumericField(characters: string): BitField {
  const value = Array.from(characters).reduce(
    (sum, character) =>
      sum * alphanumericCharacters.length + alphanumericCharacters.indexOf(character),
    0,
  );
  return [value, characters.length === 2 ? 11 : 6];
}

const emptySegment: QRSegment = { header: () => [], body: [] };

export function segmentOf(value: string): QRSegment {
  if (value === "") return emptySegment;
  if (digitsOnly.test(value)) {
    return segment(numeric, value.length, (value.match(/.{1,3}/g) ?? []).map(digitField));
  }
  if (alphanumericOnly.test(value)) {
    return segment(
      alphanumeric,
      value.length,
      (value.match(/.{1,2}/g) ?? []).map(alphanumericField),
    );
  }
  const bytes = new TextEncoder().encode(value);
  return segment(
    byte,
    bytes.length,
    Array.from(bytes, (each): BitField => [each, 8]),
  );
}

export function bitLength(fields: readonly BitField[]): number {
  return fields.reduce((sum, [, width]) => sum + width, 0);
}

const padding = [0b11101100, 0b00010001] as const;

export function paddedCodewords(fields: readonly BitField[], length: number): Uint8Array {
  const codewords = new Uint8Array(length);
  let at = 0;
  for (const [value, width] of fields) {
    for (let bit = width - 1; bit >= 0; bit -= 1, at += 1) {
      codewords[at >> 3] |= ((value >> bit) & 1) << (7 - (at & 7));
    }
  }
  const terminated = Math.ceil(Math.min(at + 4, length * 8) / 8);
  for (let index = terminated; index < length; index += 1) {
    codewords[index] = padding[(index - terminated) % 2 === 0 ? 0 : 1];
  }
  return codewords;
}

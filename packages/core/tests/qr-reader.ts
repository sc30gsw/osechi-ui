import type { EncodeQRResult } from "#/src/encode-qr.ts";
import { alignmentCentres, blockLayout, type QRVersion } from "#/src/qr-versions.ts";

const levelOfIndicator = ["M", "L", "H", "Q"] as const;
const alphanumericCharacters = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

const flips: readonly ((row: number, column: number) => number)[] = [
  (row, column) => (row + column) % 2,
  (row) => row % 2,
  (_, column) => column % 3,
  (row, column) => (row + column) % 3,
  (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2,
  (row, column) => ((row * column) % 2) + ((row * column) % 3),
  (row, column) => (((row * column) % 2) + ((row * column) % 3)) % 2,
  (row, column) => (((row + column) % 2) + ((row * column) % 3)) % 2,
];

function isFunctionModule(side: number, version: QRVersion, row: number, column: number): boolean {
  if (row === 6 || column === 6) return true;
  if (row < 9 && (column < 9 || column >= side - 8)) return true;
  if (column < 9 && row >= side - 8) return true;
  if (version >= 7 && Math.min(row, column) < 6 && Math.max(row, column) >= side - 11) return true;
  const centres = alignmentCentres(version);
  const last = side - 7;
  return centres.some((down) =>
    centres.some((across) => {
      const onAFinder =
        (down === 6 && (across === 6 || across === last)) || (down === last && across === 6);
      return !onAFinder && Math.abs(row - down) <= 2 && Math.abs(column - across) <= 2;
    }),
  );
}

function formatOf(matrix: EncodeQRResult["matrix"]) {
  const bits = Array.from({ length: 5 }, (_, column) => (matrix[8][column] ? "1" : "0")).join("");
  const format = Number.parseInt(bits, 2) ^ 0b10101;
  return { level: levelOfIndicator[format >> 3], mask: format & 7 };
}

function readingOrder(size: number): (readonly [row: number, column: number])[] {
  const pairs = Array.from({ length: size }, (_, right) => right)
    .filter((right) => (right > 6 ? right % 2 === 0 : right % 2 === 1))
    .toReversed();
  return pairs.flatMap((right, index) =>
    Array.from({ length: size }, (_, step) => (index % 2 === 0 ? size - 1 - step : step)).flatMap(
      (row) => [[row, right] as const, [row, right - 1] as const],
    ),
  );
}

function codewordsIn({ matrix, size }: EncodeQRResult, version: QRVersion, mask: number) {
  const bits = readingOrder(size)
    .filter(([row, column]) => !isFunctionModule(size, version, row, column))
    .map(([row, column]) => Number(matrix[row][column]) ^ (flips[mask](row, column) === 0 ? 1 : 0));
  return Array.from({ length: Math.floor(bits.length / 8) }, (_, index) =>
    Number.parseInt(bits.slice(index * 8, index * 8 + 8).join(""), 2),
  );
}

function times(left: number, right: number): number {
  let product = 0;
  for (let bit = 7; bit >= 0; bit -= 1) {
    product = (product << 1) ^ (product >> 7 === 1 ? 0b1_0001_1101 : 0);
    if ((right >> bit) & 1) product ^= left;
  }
  return product;
}

function isUndamaged(block: readonly number[], correction: number): boolean {
  let root = 1;
  for (let power = 0; power < correction; power += 1) {
    const at = root;
    if (block.reduce((sum, codeword) => times(sum, at) ^ codeword, 0) !== 0) return false;
    root = times(root, 2);
  }
  return true;
}

function blocksOf(codewords: readonly number[], version: QRVersion, level: "L" | "M" | "Q" | "H") {
  const { dataPerBlock, correctionPerBlock } = blockLayout(version, level);
  const data = dataPerBlock.map((): number[] => []);
  const correction = dataPerBlock.map((): number[] => []);
  let at = 0;
  for (let index = 0; index < Math.max(...dataPerBlock); index += 1) {
    for (const [block, length] of dataPerBlock.entries()) {
      if (index < length) data[block].push(codewords[at++]);
    }
  }
  for (let index = 0; index < correctionPerBlock; index += 1) {
    for (const block of correction) block.push(codewords[at++]);
  }
  return {
    text: data.flat(),
    undamaged: data.every((block, index) =>
      isUndamaged([...block, ...correction[index]], correctionPerBlock),
    ),
  };
}

type ReadBits = (width: number) => number;

function digitsIn(read: ReadBits, length: number): string {
  let text = "";
  for (let left = length; left > 0; left -= 3) {
    const digits = Math.min(left, 3);
    text += String(read(digits * 3 + 1)).padStart(digits, "0");
  }
  return text;
}

function charactersIn(read: ReadBits, length: number): string {
  let text = "";
  for (let left = length; left > 1; left -= 2) {
    const value = read(11);
    text += alphanumericCharacters[Math.floor(value / 45)] + alphanumericCharacters[value % 45];
  }
  return length % 2 === 0 ? text : text + alphanumericCharacters[read(6)];
}

function wordsIn(read: ReadBits, length: number): string {
  return new TextDecoder().decode(Uint8Array.from({ length }, () => read(8)));
}

const modes: Readonly<
  Record<number, { lengths: readonly number[]; text: (read: ReadBits, length: number) => string }>
> = {
  1: { lengths: [10, 12, 14], text: digitsIn },
  2: { lengths: [9, 11, 13], text: charactersIn },
  4: { lengths: [8, 16, 16], text: wordsIn },
};

function textIn(codewords: readonly number[], version: QRVersion): string {
  const bits = codewords.map((codeword) => codeword.toString(2).padStart(8, "0")).join("");
  let at = 0;
  const read = (width: number) => {
    at += width;
    return Number.parseInt(bits.slice(at - width, at) || "0", 2);
  };
  const mode = modes[read(4)];
  if (mode === undefined) return "";
  const size = [9, 26].filter((last) => version > last).length;
  return mode.text(read, read(mode.lengths[size]));
}

export function readQR(code: EncodeQRResult) {
  const version = ((code.size - 17) / 4) as QRVersion;
  const { level, mask } = formatOf(code.matrix);
  const { text, undamaged } = blocksOf(codewordsIn(code, version, mask), version, level);
  return { level, undamaged, value: textIn(text, version) };
}

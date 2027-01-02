import { maskPenalty } from "#/src/qr-mask-penalty.ts";
import {
  alignmentCentres,
  type QRCodeErrorCorrectionLevel,
  type QRVersion,
  sideOf,
  versionsWithVersionInformation,
} from "#/src/qr-versions.ts";

type Frame = {
  readonly side: number;
  readonly dark: Uint8Array;
  readonly reserved: Uint8Array;
};

type Position = readonly [row: number, column: number];

const masks: readonly ((row: number, column: number) => boolean)[] = [
  (row, column) => (row + column) % 2 === 0,
  (row) => row % 2 === 0,
  (_, column) => column % 3 === 0,
  (row, column) => (row + column) % 3 === 0,
  (row, column) => (Math.floor(row / 2) + Math.floor(column / 3)) % 2 === 0,
  (row, column) => ((row * column) % 2) + ((row * column) % 3) === 0,
  (row, column) => (((row * column) % 2) + ((row * column) % 3)) % 2 === 0,
  (row, column) => (((row + column) % 2) + ((row * column) % 3)) % 2 === 0,
];

const levelIndicators = { L: 0b01, M: 0b00, Q: 0b11, H: 0b10 } as const satisfies Record<
  QRCodeErrorCorrectionLevel,
  number
>;

const formatBits = 15;
const versionBits = 18;
const timingLine = 6;

function withCheckBits(value: number, generator: number, checkBits: number): number {
  let remainder = value << checkBits;
  for (let bit = 31 - Math.clz32(value); bit >= 0; bit -= 1) {
    if ((remainder >> (bit + checkBits)) & 1) remainder ^= generator << bit;
  }
  return (value << checkBits) | remainder;
}

function formatInformation(level: QRCodeErrorCorrectionLevel, mask: number): number {
  const checked = withCheckBits((levelIndicators[level] << 3) | mask, 0b101_0011_0111, 10);
  return checked ^ 0b101_0100_0001_0010;
}

function versionInformation(version: QRVersion): number {
  return withCheckBits(version, 0b1_1111_0010_0101, 12);
}

function reserve({ side, dark, reserved }: Frame, [row, column]: Position, isDark: boolean) {
  dark[row * side + column] = isDark ? 1 : 0;
  reserved[row * side + column] = 1;
}

function drawRings(
  frame: Frame,
  [row, column]: Position,
  reach: number,
  isDark: (ring: number) => boolean,
) {
  const inside = (at: number) => at >= 0 && at < frame.side;
  for (let down = -reach; down <= reach; down += 1) {
    for (let across = -reach; across <= reach; across += 1) {
      if (!inside(row + down) || !inside(column + across)) continue;
      const ring = Math.max(Math.abs(down), Math.abs(across));
      reserve(frame, [row + down, column + across], isDark(ring));
    }
  }
}

function drawFinders(frame: Frame) {
  const near = 3;
  const far = frame.side - 1 - near;
  const corners: readonly Position[] = [
    [near, near],
    [near, far],
    [far, near],
  ];
  for (const corner of corners) drawRings(frame, corner, 4, (ring) => ring !== 2 && ring !== 4);
}

function drawAlignment(frame: Frame, version: QRVersion) {
  const centres = alignmentCentres(version);
  for (const row of centres) {
    for (const column of centres) {
      const onAFinder = frame.reserved[row * frame.side + column] === 1;
      if (!onAFinder) drawRings(frame, [row, column], 2, (ring) => ring !== 1);
    }
  }
}

function drawTiming(frame: Frame) {
  for (let at = 8; at < frame.side - 8; at += 1) {
    reserve(frame, [timingLine, at], at % 2 === 0);
    reserve(frame, [at, timingLine], at % 2 === 0);
  }
}

function formatPositions(side: number, bit: number): readonly Position[] {
  const pastTheTimingLine = bit < timingLine ? bit : bit + 1;
  return [
    bit < 8 ? [pastTheTimingLine, 8] : [8, bit === 8 ? 7 : formatBits - 1 - bit],
    bit < 8 ? [8, side - 1 - bit] : [side - formatBits + bit, 8],
  ];
}

function drawFormat(frame: Frame, information: number) {
  for (let bit = 0; bit < formatBits; bit += 1) {
    const isDark = ((information >> bit) & 1) === 1;
    for (const position of formatPositions(frame.side, bit)) reserve(frame, position, isDark);
  }
}

function drawVersion(frame: Frame, version: QRVersion) {
  if (version < versionsWithVersionInformation) return;
  const information = versionInformation(version);
  for (let bit = 0; bit < versionBits; bit += 1) {
    const isDark = ((information >> bit) & 1) === 1;
    const along = Math.floor(bit / 3);
    const across = frame.side - 11 + (bit % 3);
    reserve(frame, [along, across], isDark);
    reserve(frame, [across, along], isDark);
  }
}

function frameOf(version: QRVersion): Frame {
  const side = sideOf(version);
  const frame = { side, dark: new Uint8Array(side ** 2), reserved: new Uint8Array(side ** 2) };
  drawFinders(frame);
  drawAlignment(frame, version);
  drawTiming(frame);
  drawFormat(frame, 0);
  drawVersion(frame, version);
  reserve(frame, [side - 8, 8], true);
  return frame;
}

function* dataPositions({ side, reserved }: Frame): Generator<number> {
  let upwards = true;
  for (let right = side - 1; right > 0; right -= 2) {
    if (right === timingLine) right -= 1;
    for (let step = 0; step < side; step += 1) {
      const row = upwards ? side - 1 - step : step;
      for (const position of [row * side + right, row * side + right - 1]) {
        if (reserved[position] === 0) yield position;
      }
    }
    upwards = !upwards;
  }
}

function placeCodewords(frame: Frame, codewords: readonly number[]) {
  let bit = 0;
  for (const position of dataPositions(frame)) {
    frame.dark[position] = ((codewords[bit >> 3] ?? 0) >> (7 - (bit & 7))) & 1;
    bit += 1;
  }
}

function masked(frame: Frame, level: QRCodeErrorCorrectionLevel, mask: number): Frame {
  const { side, reserved } = frame;
  const dark = frame.dark.map((module, position) =>
    reserved[position] === 0 && masks[mask](Math.floor(position / side), position % side)
      ? module ^ 1
      : module,
  );
  const result = { side, dark, reserved };
  drawFormat(result, formatInformation(level, mask));
  return result;
}

export type QRSymbol = Pick<Frame, "side" | "dark">;

export function symbolOf(
  version: QRVersion,
  level: QRCodeErrorCorrectionLevel,
  codewords: readonly number[],
): QRSymbol {
  const frame = frameOf(version);
  placeCodewords(frame, codewords);
  const candidates = masks.map((_, mask) => {
    const symbol = masked(frame, level, mask);
    return { symbol, penalty: maskPenalty(symbol) };
  });
  return candidates.reduce((best, each) => (each.penalty < best.penalty ? each : best)).symbol;
}

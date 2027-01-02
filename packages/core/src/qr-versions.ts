/** @public */
export type QRCodeErrorCorrectionLevel = "L" | "M" | "Q" | "H";

type BlockPlan = readonly [blocks: number, correctionPerBlock: number];

const blockPlans = {
  1: { L: [1, 7], M: [1, 10], Q: [1, 13], H: [1, 17] },
  2: { L: [1, 10], M: [1, 16], Q: [1, 22], H: [1, 28] },
  3: { L: [1, 15], M: [1, 26], Q: [2, 18], H: [2, 22] },
  4: { L: [1, 20], M: [2, 18], Q: [2, 26], H: [4, 16] },
  5: { L: [1, 26], M: [2, 24], Q: [4, 18], H: [4, 22] },
  6: { L: [2, 18], M: [4, 16], Q: [4, 24], H: [4, 28] },
  7: { L: [2, 20], M: [4, 18], Q: [6, 18], H: [5, 26] },
  8: { L: [2, 24], M: [4, 22], Q: [6, 22], H: [6, 26] },
  9: { L: [2, 30], M: [5, 22], Q: [8, 20], H: [8, 24] },
  10: { L: [4, 18], M: [5, 26], Q: [8, 24], H: [8, 28] },
  11: { L: [4, 20], M: [5, 30], Q: [8, 28], H: [11, 24] },
  12: { L: [4, 24], M: [8, 22], Q: [10, 26], H: [11, 28] },
  13: { L: [4, 26], M: [9, 22], Q: [12, 24], H: [16, 22] },
  14: { L: [4, 30], M: [9, 24], Q: [16, 20], H: [16, 24] },
  15: { L: [6, 22], M: [10, 24], Q: [12, 30], H: [18, 24] },
  16: { L: [6, 24], M: [10, 28], Q: [17, 24], H: [16, 30] },
  17: { L: [6, 28], M: [11, 28], Q: [16, 28], H: [19, 28] },
  18: { L: [6, 30], M: [13, 26], Q: [18, 28], H: [21, 28] },
  19: { L: [7, 28], M: [14, 26], Q: [21, 26], H: [25, 26] },
  20: { L: [8, 28], M: [16, 26], Q: [20, 30], H: [25, 28] },
  21: { L: [8, 28], M: [17, 26], Q: [23, 28], H: [25, 30] },
  22: { L: [9, 28], M: [17, 28], Q: [23, 30], H: [34, 24] },
  23: { L: [9, 30], M: [18, 28], Q: [25, 30], H: [30, 30] },
  24: { L: [10, 30], M: [20, 28], Q: [27, 30], H: [32, 30] },
  25: { L: [12, 26], M: [21, 28], Q: [29, 30], H: [35, 30] },
  26: { L: [12, 28], M: [23, 28], Q: [34, 28], H: [37, 30] },
  27: { L: [12, 30], M: [25, 28], Q: [34, 30], H: [40, 30] },
  28: { L: [13, 30], M: [26, 28], Q: [35, 30], H: [42, 30] },
  29: { L: [14, 30], M: [28, 28], Q: [38, 30], H: [45, 30] },
  30: { L: [15, 30], M: [29, 28], Q: [40, 30], H: [48, 30] },
  31: { L: [16, 30], M: [31, 28], Q: [43, 30], H: [51, 30] },
  32: { L: [17, 30], M: [33, 28], Q: [45, 30], H: [54, 30] },
  33: { L: [18, 30], M: [35, 28], Q: [48, 30], H: [57, 30] },
  34: { L: [19, 30], M: [37, 28], Q: [51, 30], H: [60, 30] },
  35: { L: [19, 30], M: [38, 28], Q: [53, 30], H: [63, 30] },
  36: { L: [20, 30], M: [40, 28], Q: [56, 30], H: [66, 30] },
  37: { L: [21, 30], M: [43, 28], Q: [59, 30], H: [70, 30] },
  38: { L: [22, 30], M: [45, 28], Q: [62, 30], H: [74, 30] },
  39: { L: [24, 30], M: [47, 28], Q: [65, 30], H: [77, 30] },
  40: { L: [25, 30], M: [49, 28], Q: [68, 30], H: [81, 30] },
} as const satisfies Readonly<Record<number, Record<QRCodeErrorCorrectionLevel, BlockPlan>>>;

export type QRVersion = keyof typeof blockPlans;

const versions = Object.keys(blockPlans).map(Number) as QRVersion[];

export const versionsWithVersionInformation = 7;

const bitsPerCodeword = 8;
const finderCorner = 8;
const alignmentSide = 5;

export function sideOf(version: QRVersion): number {
  return 17 + 4 * version;
}

export function alignmentCentres(version: QRVersion): readonly number[] {
  if (version === 1) return [];
  const first = 6;
  const last = sideOf(version) - 1 - first;
  const gaps = Math.floor(version / 7) + 1;
  const step = version === 32 ? 26 : 2 * Math.ceil((last - first) / gaps / 2);
  return [first, ...Array.from({ length: gaps }, (_, index) => last - (gaps - 1 - index) * step)];
}

function modulesForCodewords(version: QRVersion): number {
  const side = sideOf(version);
  const centres = alignmentCentres(version).length;
  const patterns = centres === 0 ? 0 : centres ** 2 - 3;
  const onTheTimingLines = Math.max(0, centres - 2) * 2;
  const timing = 2 * (side - 2 * finderCorner);
  const formatAndDarkModule = 31;
  const versionInformation = version < versionsWithVersionInformation ? 0 : 36;
  return (
    side ** 2 -
    3 * finderCorner ** 2 -
    timing -
    patterns * alignmentSide ** 2 +
    onTheTimingLines * alignmentSide -
    formatAndDarkModule -
    versionInformation
  );
}

export type BlockLayout = {
  readonly dataPerBlock: readonly number[];
  readonly correctionPerBlock: number;
};

export function blockLayout(version: QRVersion, level: QRCodeErrorCorrectionLevel): BlockLayout {
  const [blocks, correctionPerBlock] = blockPlans[version][level];
  const codewords = Math.floor(modulesForCodewords(version) / bitsPerCodeword);
  const shorter = Math.floor(codewords / blocks);
  const longerBlocks = codewords % blocks;
  return {
    correctionPerBlock,
    dataPerBlock: Array.from(
      { length: blocks },
      (_, index) => shorter + (index < blocks - longerBlocks ? 0 : 1) - correctionPerBlock,
    ),
  };
}

export function dataCodewords(version: QRVersion, level: QRCodeErrorCorrectionLevel): number {
  return blockLayout(version, level).dataPerBlock.reduce((sum, length) => sum + length, 0);
}

export function smallestVersion(
  level: QRCodeErrorCorrectionLevel,
  bitsIn: (version: QRVersion) => number,
): QRVersion | undefined {
  return versions.find(
    (version) => bitsIn(version) <= dataCodewords(version, level) * bitsPerCodeword,
  );
}

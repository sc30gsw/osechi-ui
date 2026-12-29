import { withErrorCorrection } from "#/src/qr-error-correction.ts";
import { bitLength, paddedCodewords, segmentOf } from "#/src/qr-segment.ts";
import { type QRSymbol, symbolOf } from "#/src/qr-symbol.ts";
import {
  blockLayout,
  dataCodewords,
  type QRCodeErrorCorrectionLevel,
  smallestVersion,
} from "#/src/qr-versions.ts";

/** @public */
export type EncodeQROptions = {
  /** `"M"` unless given. A higher level keeps the code readable with more of it damaged or covered, and makes it larger. */
  errorCorrectionLevel?: QRCodeErrorCorrectionLevel;
};

/** @public */
export type EncodeQRResult = {
  /** The rows of the code from top to bottom, `true` for a dark module. */
  matrix: boolean[][];
  /** Modules in a side, without the quiet zone. */
  size: number;
};

export function qrSymbolOf(value: string, level: QRCodeErrorCorrectionLevel): QRSymbol | undefined {
  const { header, body } = segmentOf(value);
  const bodyLength = bitLength(body);
  const version = smallestVersion(level, (each) => bitLength(header(each)) + bodyLength);
  if (version === undefined) return undefined;
  const data = paddedCodewords([...header(version), ...body], dataCodewords(version, level));
  return symbolOf(version, level, withErrorCorrection(data, blockLayout(version, level)));
}

/**
 * The modules of the QR code of `value`, for a drawing of your own. It takes the shortest of the numeric, alphanumeric and byte (UTF-8) modes that holds the whole value, and the smallest version it fits. Throws a `RangeError` when `value` is too long for the largest version at the level.
 *
 * @public
 */
export function encodeQR(value: string, options?: EncodeQROptions): EncodeQRResult {
  const level = options?.errorCorrectionLevel ?? "M";
  const symbol = qrSymbolOf(value, level);
  if (symbol === undefined) {
    throw new RangeError(`encodeQR: the value is too long for a QR code at level ${level}.`);
  }
  const { side, dark } = symbol;
  return {
    size: side,
    matrix: Array.from({ length: side }, (_, row) =>
      Array.from({ length: side }, (__, column) => dark[row * side + column] === 1),
    ),
  };
}

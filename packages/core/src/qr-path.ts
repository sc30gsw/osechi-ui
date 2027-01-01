import type { QRSymbol } from "#/src/qr-symbol.ts";

export function qrPathOf({ side, dark }: QRSymbol, quietZone: number): string {
  let path = "";
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const start = column;
      while (column < side && dark[row * side + column] === 1) column += 1;
      const run = column - start;
      if (run > 0) path += `M${start + quietZone},${row + quietZone}h${run}v1h-${run}z`;
    }
  }
  return path;
}

const smallestReadableQuietZone = 4;

export function quietZoneOf(margin: number | undefined): number {
  return margin === undefined || !Number.isFinite(margin)
    ? smallestReadableQuietZone
    : Math.max(0, Math.floor(margin));
}

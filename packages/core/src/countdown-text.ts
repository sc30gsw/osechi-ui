const unitMs = { D: 86_400_000, H: 3_600_000, m: 60_000, s: 1000, S: 1 } as const;

type Unit = keyof typeof unitMs;

const units: readonly Unit[] = ["D", "H", "m", "s", "S"];

const pieces = /\[([^\]]*)\]|D+|H+|m+|s+|S+/g;

const isUnit = (letter: string): letter is Unit => Object.hasOwn(unitMs, letter);

function unitsIn(format: string): readonly Unit[] {
  const letters = new Set([...format.matchAll(pieces)].map(([piece]) => piece.charAt(0)));
  return units.filter((unit) => letters.has(unit));
}

function fractionText(ms: number, places: number): string {
  const kept = Math.min(places, 3);
  return String(Math.floor(ms / 10 ** (3 - kept))).padStart(places, "0");
}

export function showsFractions(format: string): boolean {
  return unitsIn(format).includes("S");
}

export function countdownText(ms: number, format: string): string {
  const shown = unitsIn(format);
  const smallest = unitMs[shown.at(-1) ?? "S"];
  const left = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  const total = smallest === unitMs.S ? Math.floor(left) : Math.ceil(left / smallest) * smallest;
  const amountOf = (unit: Unit) => {
    const larger = shown[shown.indexOf(unit) - 1];
    const rest = larger === undefined ? total : total % unitMs[larger];
    return Math.floor(rest / unitMs[unit]);
  };
  return format.replaceAll(pieces, (piece, literal: string | undefined) => {
    const letter = piece.charAt(0);
    if (literal !== undefined || !isUnit(letter)) return literal ?? "";
    return letter === "S"
      ? fractionText(total % 1000, piece.length)
      : String(amountOf(letter)).padStart(piece.length, "0");
  });
}

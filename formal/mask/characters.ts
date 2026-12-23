import type { TlaValue } from "#/scripts/formal/tla-value.ts";

/** How long a sequence of the model is. The chart gives one as an object keyed from 1. */
export function charactersIn(sequence: TlaValue, where: string): number {
  if (typeof sequence !== "object" || sequence === null) {
    throw new Error(`${where}: the model holds no sequence of characters.`);
  }
  return Object.keys(sequence).length;
}

import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

/** The characters of a sequence of the model. The chart gives one as an object keyed from 1. */
export function charactersIn(sequence: TlaValue, where: string): string {
  if (typeof sequence !== "object" || sequence === null) {
    throw new Error(`${where}: the model holds no sequence of characters.`);
  }
  return Object.values(sequence)
    .map((char: TlaValue) => numberIn(char, where))
    .join("");
}

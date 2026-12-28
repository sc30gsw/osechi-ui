import { parseAction } from "#/scripts/formal/state-graph.ts";

export function wordsFor(
  words: Readonly<Record<string, string>>,
  name: string,
  where: string,
): string {
  const told = words[name];
  if (told === undefined) throw new Error(`${where} has no words for ${name}.`);
  return told;
}

export function stepWords(
  steps: Readonly<Record<string, string>>,
  label: string,
  where: string,
): string {
  return wordsFor(steps, parseAction(label).action, where);
}

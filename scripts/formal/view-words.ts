export function wordsFor(
  words: Readonly<Record<string, string>>,
  name: string,
  where: string,
): string {
  const told = words[name];
  if (told === undefined) throw new Error(`${where} has no words for ${name}.`);
  return told;
}

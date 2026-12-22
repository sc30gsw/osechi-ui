const tokens = [
  "YYYY",
  "YY",
  "GGGG",
  "MMMM",
  "MMM",
  "MM",
  "M",
  "Do",
  "DD",
  "D",
  "dddd",
  "ddd",
  "dd",
  "d",
  "HH",
  "H",
  "hh",
  "h",
  "kk",
  "k",
  "mm",
  "m",
  "SSS",
  "ss",
  "s",
  "A",
  "a",
  "Q",
  "WW",
  "W",
  "X",
  "x",
  "ZZ",
  "Z",
  "zzz",
  "z",
] as const;

export type Token = (typeof tokens)[number];

export type FormatPart = { token: Token } | { literal: string };

export function partsOf(format: string): readonly FormatPart[] {
  const pattern = new RegExp(`\\[([^\\]]+)\\]|(${tokens.join("|")})|[^]`, "gu");
  return Array.from(format.matchAll(pattern), ([text, escaped]) => {
    const token = escaped === undefined ? tokens.find((known) => known === text) : undefined;
    return token === undefined ? { literal: escaped ?? text } : { token };
  });
}

export function namesADay(parts: readonly FormatPart[]): boolean {
  return parts.some((part) => "token" in part && ["D", "DD", "Do"].includes(part.token));
}

import type { OsechiColor } from "#/src/colors.ts";

/** @public */
export type HighlightTerm = {
  /** The text to find. */
  readonly text: string;
  /** The colour behind this term, over the component's `color`: a palette, a palette's shade or any CSS colour. */
  readonly color?: OsechiColor;
};

export type HighlightPiece = {
  readonly text: string;
  /** The term this piece matches, and none for the text between two matches. */
  readonly term?: HighlightTerm;
};

export type HighlightMatching = {
  readonly wholeWord: boolean;
  readonly caseInsensitive: boolean;
  readonly accentInsensitive: boolean;
};

type Folded = {
  readonly text: string;
  readonly offsets: readonly number[];
};

type Needle = {
  readonly term: HighlightTerm;
  readonly pattern: string;
};

const accents = /(?=\p{M})[\p{Diacritic}\p{Script=Inherited}\p{Script=Arabic}]/gu;

function folded(text: string, accentInsensitive: boolean): Folded {
  const characters = Array.from(text, (character) => ({
    character,
    kept: accentInsensitive ? character.normalize("NFD").replace(accents, "") : character,
  }));
  const offsets: number[] = [];
  let offset = 0;
  for (const { character, kept } of characters) {
    offsets.push(...Array.from({ length: kept.length }, () => offset));
    offset += character.length;
  }
  return { text: characters.map(({ kept }) => kept).join(""), offsets: [...offsets, offset] };
}

function needlesOf(terms: readonly HighlightTerm[], accentInsensitive: boolean): Needle[] {
  return terms
    .map((term) => ({ term, sought: folded(term.text, accentInsensitive).text.trim() }))
    .filter(({ sought }) => sought !== "")
    .reverse()
    .sort(
      (one, other) =>
        other.sought.length - one.sought.length ||
        Number(Boolean(other.term.color)) - Number(Boolean(one.term.color)),
    )
    .map(({ term, sought }) => ({
      term,
      pattern: sought.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"),
    }));
}

/** Splits `text` into the pieces that match a term and the ones between them. The longest term wins where several match, and a match never ends inside a character. */
export function highlightPieces(
  text: string,
  terms: readonly HighlightTerm[],
  { wholeWord, caseInsensitive, accentInsensitive }: HighlightMatching,
): HighlightPiece[] {
  const needles = needlesOf(terms, accentInsensitive);
  if (needles.length === 0) return text === "" ? [] : [{ text }];
  const flags = `${caseInsensitive ? "i" : ""}${wholeWord ? "u" : ""}`;
  const matcher = (pattern: string, mode: "g" | "y") =>
    new RegExp(
      wholeWord
        ? `(?<![\\p{L}\\p{N}_]\\p{M}*)(?:${pattern})(?![\\p{L}\\p{M}\\p{N}_])`
        : `(?:${pattern})`,
      `${mode}${flags}`,
    );
  const anyTerm = matcher(needles.map(({ pattern }) => pattern).join("|"), "g");
  const eachTerm = needles.map(({ term, pattern }) => ({ term, at: matcher(pattern, "y") }));
  const searched = folded(text, accentInsensitive);
  const startsCharacter = (index: number) =>
    searched.offsets[index] !== searched.offsets[index - 1];
  const matchAt = (index: number) =>
    startsCharacter(index)
      ? eachTerm.find(({ at }) => {
          at.lastIndex = index;
          return at.test(searched.text) && startsCharacter(at.lastIndex);
        })
      : undefined;
  const pieces: HighlightPiece[] = [];
  let shownTo = 0;
  const showTo = (end: number, term?: HighlightTerm) => {
    if (end > shownTo) pieces.push({ text: text.slice(shownTo, end), term });
    shownTo = end;
  };
  for (let found = anyTerm.exec(searched.text); found; found = anyTerm.exec(searched.text)) {
    const match = matchAt(found.index);
    if (match === undefined) {
      anyTerm.lastIndex = found.index + 1;
      while (!startsCharacter(anyTerm.lastIndex)) anyTerm.lastIndex += 1;
      continue;
    }
    anyTerm.lastIndex = match.at.lastIndex;
    showTo(searched.offsets[found.index] ?? 0);
    showTo(searched.offsets[anyTerm.lastIndex] ?? text.length, match.term);
  }
  showTo(text.length);
  return pieces;
}

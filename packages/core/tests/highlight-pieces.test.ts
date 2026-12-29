import { spawnSync } from "node:child_process";
import { join } from "node:path";
import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { highlightPieces, type HighlightMatching } from "#/src/highlight-pieces.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const character = fc.constantFrom(
  "a",
  "A",
  "e",
  "é",
  "É",
  "e\u0301",
  "사",
  "산",
  "कि",
  "क",
  "👍",
  " ",
  "_",
  "+",
  ".",
);

const words = fc.array(character, { maxLength: 12 }).map((characters) => characters.join(""));

const terms = fc.array(
  fc.record({ text: fc.array(character, { maxLength: 3 }).map((all) => all.join("")) }),
  { maxLength: 4 },
);

const matching: fc.Arbitrary<HighlightMatching> = fc.record({
  wholeWord: fc.boolean(),
  caseInsensitive: fc.boolean(),
  accentInsensitive: fc.boolean(),
});

const characters = new Intl.Segmenter("en", { granularity: "grapheme" });

test("the pieces put together are the text, none is empty beside another, and no two without a term follow each other", async (context) => {
  await assertProperty(
    context,
    fc.property(words, terms, matching, (text, given, how) => {
      const pieces = highlightPieces(text, given, how);
      expect(pieces.map((piece) => piece.text).join("")).toBe(text);
      expect(pieces.length > 1 && pieces.some((piece) => piece.text === "")).toBe(false);
      expect(pieces.filter((piece, at) => !piece.term && at > 0 && !pieces[at - 1]?.term)).toEqual(
        [],
      );
    }),
  );
});

test("a text that holds a term, with accents and case that count, is marked wherever a plain search from the left finds it", async (context) => {
  await assertProperty(
    context,
    fc.property(words, terms, (text, given) => {
      const sought = given.map((term) => term.text.trim()).filter((term) => term !== "");
      const expected: string[] = [];
      for (let at = 0; at < text.length;) {
        const longest = sought
          .filter((term) => text.startsWith(term, at))
          .sort((one, other) => other.length - one.length)
          .at(0);
        if (longest !== undefined) expected.push(longest);
        at += longest?.length ?? 1;
      }
      const pieces = highlightPieces(text, given, {
        wholeWord: false,
        caseInsensitive: false,
        accentInsensitive: false,
      });
      expect(pieces.flatMap((piece) => (piece.term ? [piece.text] : []))).toEqual(expected);
    }),
  );
});

test("with accents ignored, a term of Latin letters and syllables that is a run of whole characters of the text is marked, and a mark never cuts a character", async (context) => {
  const plain = fc.constantFrom("a", "e", "é", "e\u0301", "사", "산", "x");
  await assertProperty(
    context,
    fc.property(
      fc.array(plain, { maxLength: 6 }),
      fc.array(plain, { minLength: 1, maxLength: 3 }),
      fc.array(plain, { maxLength: 6 }),
      (before, term, after) => {
        const text = [...before, ...term, ...after].join("");
        const pieces = highlightPieces(text, [{ text: term.join("") }], {
          wholeWord: false,
          caseInsensitive: true,
          accentInsensitive: true,
        });
        expect(pieces.some((piece) => piece.term)).toBe(true);
        const count = (of: string) => [...characters.segment(of)].length;
        expect(pieces.reduce((sum, piece) => sum + count(piece.text), 0)).toBe(count(text));
      },
    ),
  );
});

test("a symbol with a combining mark beside a word does not join it, and a vowel sign does", () => {
  const wholeWord = { wholeWord: true, caseInsensitive: true, accentInsensitive: true };
  expect(highlightPieces("❤️hello", [{ text: "hello" }], wholeWord).at(-1)?.term).toBeDefined();
  expect(highlightPieces("किताब", [{ text: "ताब" }], wholeWord)).toEqual([{ text: "किताब" }]);
});

test("a term that is a part of a character outside the basic plane marks nothing as a whole word, and the search ends", () => {
  const vowelSign = "\u{1112E}";
  const part = "\u{11127}";
  expect(vowelSign.normalize("NFD")).toContain(part);
  const wholeWord = { wholeWord: true, caseInsensitive: true, accentInsensitive: true };
  const search = `
    import { highlightPieces } from "#/src/highlight-pieces.ts";
    const pieces = highlightPieces(${JSON.stringify(vowelSign)}, [{ text: ${JSON.stringify(part)} }], ${JSON.stringify(wholeWord)});
    console.log(JSON.stringify(pieces));
  `;
  const { signal, stdout } = spawnSync(
    process.execPath,
    ["--input-type=module", "--eval", search],
    { cwd: join(import.meta.dirname, ".."), encoding: "utf8", timeout: 3000 },
  );
  expect(signal, "stopped before the search ended").toBeNull();
  expect(JSON.parse(stdout)).toEqual([{ text: vowelSign }]);
});

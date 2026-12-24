import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { osOf } from "#/src/internal-os.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const firstNamedWins = [
  { os: "ios", names: ["iPhone", "iPad", "iPod"] },
  { os: "macos", names: ["Macintosh", "MacIntel", "MacPPC", "Mac68K"] },
  { os: "windows", names: ["Win32", "Win64", "Windows", "WinCE"] },
  { os: "android", names: ["Android"] },
  { os: "chromeos", names: ["CrOS"] },
  { os: "linux", names: ["Linux"] },
] as const;

const named = fc.constantFrom(
  ...firstNamedWins.flatMap(({ names }, rank) => names.map((name) => ({ name, rank }))),
);

const noise = fc.constantFrom("Mozilla/5.0", "(X11;", "AppleWebKit/537.36", "win", "mac OS X", "");

const casing = fc.constantFrom(
  (text: string) => text,
  (text: string) => text.toUpperCase(),
  (text: string) => text.toLowerCase(),
);

const word = fc.oneof(
  fc.record({ text: noise, rank: fc.constant(undefined), cased: casing }),
  named.chain(({ name, rank }) =>
    fc.record({ text: fc.constant(name), rank: fc.constant(rank), cased: casing }),
  ),
);

test("for any user agent, the first system in the order that it names wins, in any case, and a Mac that takes touch is ios", async (context) => {
  await assertProperty(
    context,
    fc.property(fc.array(word, { maxLength: 6 }), fc.boolean(), (words, takesTouch) => {
      const agent = words.map(({ text, cased }) => cased(text)).join(" ");
      const ranks = words.flatMap(({ rank }) => (rank === undefined ? [] : [rank]));
      const first = ranks.length === 0 ? undefined : firstNamedWins[Math.min(...ranks)]?.os;
      const expected = first === "macos" && takesTouch ? "ios" : (first ?? "undetermined");

      expect(osOf(agent, takesTouch)).toBe(expected);
    }),
  );
});

import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { formatMask, generatePattern, isMaskComplete, unformatMask } from "#/src/index.ts";
import type { MaskTokens } from "#/src/index.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const masks = fc
  .array(fc.constantFrom("9", "a", "A", "*", "#", "(", ")", "-", " ", ".", "\\9", "\\a"), {
    minLength: 1,
    maxLength: 10,
  })
  .map((parts) => parts.join(""));
const maybeOptional = fc
  .tuple(masks, masks, fc.boolean())
  .map(([start, end, optional]) => (optional ? `${start}?${end}` : start));
const texts = fc.stringMatching(/^[0-9A-Za-z()+ .-]{0,14}$/);

test("for every generated mask and text, what formatMask writes reads back and writes the same again, and, with no slot passed over, is complete exactly when its pattern matches it", async (context) => {
  await assertProperty(
    context,
    fc.property(maybeOptional, texts, (mask, text) => {
      const written = formatMask(text, { mask });
      const raw = unformatMask(written, { mask });
      expect(formatMask(raw, { mask })).toBe(written);
      expect(unformatMask(formatMask(raw, { mask }), { mask })).toBe(raw);
      const pattern = new RegExp(`^(?:${generatePattern("full", { mask })})$`);
      if (raw !== "" && !written.includes("_"))
        expect(isMaskComplete(written, { mask })).toBe(pattern.test(written));
    }),
  );
});

test("formatMask fits the value again where the other mask differs in one literal or one token alone", () => {
  const dotted = (raw: string) => (raw.length > 2 ? { mask: "99.99" } : undefined);
  const lowDigits = (raw: string) => (raw.startsWith("1") ? { tokens: { 9: /[0-5]/ } } : undefined);
  expect([
    formatMask("91(", { mask: "99-99", modify: dotted }),
    formatMask("912", { mask: "99-99", modify: dotted }),
    formatMask("a1.9", { mask: "99-99", modify: lowDigits }),
  ]).toEqual(["91-", "91.2", "1"]);
});

test("a value that makes a part of the mask optional is written up to the literal before that part", () => {
  const modify = (raw: string) => ({ mask: raw.length > 1 ? "9?-9" : "9-9" });

  expect(formatMask("-1", { mask: "99-99", modify })).toBe("1-");
});

test("isMaskComplete takes a literal of the text for the value where the slots take any character", () => {
  const modify = (raw: string) => ({ mask: raw.length > 1 ? "9?-9" : "9-9" });

  expect(isMaskComplete(".-", { mask: "99-99", modify, tokens: { 9: /.*/ } })).toBe(false);
});

test("a token that is no regular expression, as JSON gives it, counts as not given", () => {
  const tokens: MaskTokens = JSON.parse('{ "1": "[", "9": ["["] }');
  const modify = () => ({ tokens });

  expect(formatMask("5", { mask: "1-9", tokens })).toBe("1-5");
  expect(formatMask("7", { mask: "9", modify, tokens: { 9: /[0-7]/ } })).toBe("7");
  expect(formatMask("8", { mask: "9", modify, tokens: { 9: /[0-7]/ } })).toBe("");
});

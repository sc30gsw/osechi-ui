import { describe, expect, test } from "vite-plus/test";
import { lineLimit, problemsOf, sectionOrder } from "#/scripts/pull-request-text.ts";
import { bodyWith, inVerification, minimal, title } from "#/tests/pull-request-text-cases.ts";

const unchanged = undefined;
const problems = (body: string) => problemsOf({ title, body }, unchanged);
const countedLines = (body: string) => problems(body).filter((each) => each.includes("lines"));
const withScope = (body: string, text: string) =>
  body.replace("## Scope\n\nText.\n", `## Scope\n\n${text}`);

const evidenceBlock = (sha: string) =>
  [
    `<!-- evidence-video:sha=${sha} name=form-chromium -->`,
    "",
    "https://github.com/user-attachments/assets/c55203f9-e895-4aec-86c4-74894bbd497f",
    "",
    "<!-- /evidence-video -->",
  ].join("\n");

describe("a body's structure", () => {
  test(
    "does not count the lines of the evidence-video marker and blocks the owner's bot writes",
    { tags: ["rule:pull-request-body-structure"] },
    () => {
      const base = bodyWith(minimal);
      const spare = lineLimit - base.trimEnd().split("\n").length;
      const filler = "Text.\n".repeat(spare - 8);
      const block = `<!-- evidence-video -->\n\n${evidenceBlock("5204018")}\n\n${evidenceBlock("a1b2c3d")}\n`;
      const body = inVerification(withScope(base, filler), block);

      expect(body.trimEnd().split("\n").length).toBeGreaterThan(lineLimit);
      expect(countedLines(body)).toEqual([]);
      expect(countedLines(withScope(base, "Text.\n".repeat(spare + 1)))).toHaveLength(1);
    },
  );

  test(
    "counts an evidence-video block that holds more than the lines the bot writes",
    { tags: ["rule:pull-request-body-structure"] },
    () => {
      const base = bodyWith(minimal);
      const spare = lineLimit - base.trimEnd().split("\n").length;
      const stuffed = [
        "<!-- evidence-video:sha=5204018 name=form-chromium -->",
        ...Array.from({ length: spare + 8 }, () => "Text."),
        "<!-- /evidence-video -->",
      ].join("\n");

      expect(countedLines(inVerification(base, stuffed))).toHaveLength(1);
    },
  );

  test.for(
    sectionOrder.flatMap((section) => [
      [section, `**${section}:** Text.`],
      [section, `**${section}**`],
      [section, `- **${section.toLowerCase()}:** Text.`],
    ]),
  )(
    "fails a bold line that names the section %s with %j in place of its heading",
    { tags: ["rule:pull-request-body-structure"] },
    ([section, line]) => {
      const body = withScope(bodyWith(minimal), `${line}\n`);

      expect(problems(body).join("\n")).toContain(`Write it as the heading "## ${section}"`);
    },
  );

  test(
    "lets a bold word start a line when it names no section, and a section's own heading stand",
    { tags: ["rule:pull-request-body-structure"] },
    () => {
      const body = withScope(
        bodyWith(minimal),
        "**Note:** Text.\n\n**Scopes** are listed below.\n",
      );

      expect(problems(body)).toEqual([]);
    },
  );

  test.for([
    ["(1) a (2) b", "- one\n(1) a、(2) b"],
    ["（1）a（2）b", "Text.\n（1）a、（2）b"],
  ])(
    "fails a paragraph that numbers its items %s",
    { tags: ["rule:pull-request-body-structure"] },
    ([, text]) => {
      const body = withScope(bodyWith(minimal), `${text}\n`);

      expect(problems(body).join("\n")).toContain("Write each as its own list item");
    },
  );

  test(
    "lets a list item hold a number in parentheses",
    { tags: ["rule:pull-request-body-structure"] },
    () => {
      const body = withScope(
        bodyWith(minimal),
        "- A call such as `f(1)` and (1) in a list.\n- (1) one.\n",
      );

      expect(problems(body)).toEqual([]);
    },
  );
});

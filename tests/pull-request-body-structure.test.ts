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
    { tags: ["rule:pull-request-text-one-minute"] },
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
    "counts an evidence-video block whose lines are not the shape the bot writes, and the blocks past the fourth",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const base = bodyWith(minimal);
      const spare = lineLimit - base.trimEnd().split("\n").length;
      const stuffed = [
        "<!-- evidence-video:sha=5204018 name=form-chromium -->",
        ...Array.from({ length: 5 }, () => "Text."),
        "<!-- /evidence-video -->",
      ].join("\n");
      const twenty = Array.from({ length: 20 }, () => evidenceBlock("5204018")).join("\n");

      expect(
        countedLines(inVerification(withScope(base, "Text.\n".repeat(spare)), stuffed)),
      ).toHaveLength(1);
      expect(countedLines(inVerification(base, twenty))).toHaveLength(1);
    },
  );

  test.for(
    sectionOrder.flatMap((section) => [
      [section, `**${section}:** Text.`],
      [section, `**${section}**`],
      [section, `- **${section.toLowerCase()}:** Text.`],
      [section, `1. **${section}:** Text.`],
      [section, `> **${section}:** Text.`],
      [section, `- [ ] **${section}**: Text.`],
      [section, `***${section}:*** Text.`],
    ]),
  )(
    "fails a bold line that names the section %s with %j in place of its heading. It does not see a heading in disguise under another bold word, a list item that holds more than one fact, or a numbered run-on written as 1. or with a letter. It reads a table or link line as text",
    { tags: ["rule:pull-request-text-one-minute"] },
    ([section, line]) => {
      const body = withScope(bodyWith(minimal), `${line}\n`);

      expect(problems(body).join("\n")).toContain(`Write it as the heading "## ${section}"`);
    },
  );

  test(
    "lets a bold word start a line when it names no section, and a section's own heading stand",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const body = withScope(
        bodyWith(minimal),
        "**Note:** Text.\n\n**Scopes** are listed below.\n",
      );

      expect(problems(body)).toEqual([]);
    },
  );

  test.for([
    ["(1) a (2) b", "Text.\n(1) a、(2) b"],
    ["（1）a（2）b", "Text.\n（1）a、（2）b"],
  ])(
    "fails a paragraph that numbers its items %s",
    { tags: ["rule:pull-request-text-one-minute"] },
    ([, text]) => {
      const body = withScope(bodyWith(minimal), `${text}\n`);

      expect(problems(body).join("\n")).toContain("Write each as its own list item");
    },
  );

  test.for([
    ["a list item", "- (1) a and (2) b.\n"],
    ["a code span in a paragraph", "Calls `f(1)` and `f(2)` agree.\n"],
    [
      "an indented continuation of a list item",
      "- **Order**: the stack closes\n  first, (1) on Escape and (2) on close all.\n",
    ],
    ["a lazy continuation of a list item", "- one\n(1) a、(2) b\n"],
    ["an indented code block", "Text.\n\n    f(1) + f(2)\n\n    **Scope** = 1\n"],
    [
      "a second paragraph of a list item",
      "- **Order**: closes first.\n\n  Then (1) on Escape and (2) on close all.\n",
    ],
    ["a second paragraph of a numbered item", "1. First.\n\n   It does (1) a and (2) b.\n"],
    ["a quote", "> We do (1) x and (2) y.\n"],
  ])(
    "lets %s hold a number in parentheses. A quote line, and a line indented two spaces or more under a list item, is read as part of the list, so it is exempt from the numbered-items check and not from the bold one. A list nested under a quote is read as that quote",
    { tags: ["rule:pull-request-text-one-minute"] },
    ([, text]) => {
      expect(problems(withScope(bodyWith(minimal), text))).toEqual([]);
    },
  );

  test.for([
    ["a second paragraph of a list item", "- First point.\n\n    **Tradeoffs:** we drop X.\n"],
    ["a nested item", "- Notes:\n\n    - **Tradeoffs:** we drop X.\n"],
  ])(
    "fails a bold section name in %s",
    { tags: ["rule:pull-request-text-one-minute"] },
    ([, text]) => {
      expect(problems(withScope(bodyWith(minimal), text)).join("\n")).toContain(
        'Write it as the heading "## Tradeoffs"',
      );
    },
  );
});

import { imagesEnd, imagesStart } from "#/scripts/pull-request-cases.ts";
import { describe, expect, test } from "vite-plus/test";
import {
  chartLineCap,
  chartLinesCap,
  lineLimit,
  linesPerImage,
  writingProblems,
} from "#/scripts/pull-request-writing.ts";

import { bodyWith, inVerification, minimal, title } from "#/tests/pull-request-text-cases.ts";

const problems = (body: string) => writingProblems({ title, body });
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
});

describe("the title and the length", () => {
  test.each([
    [
      "a title with no type",
      "Check the text of every pull request",
      "is not a Conventional Commit",
    ],
    [
      "a title with an unknown type",
      "feature: check pull requests",
      "is not a Conventional Commit",
    ],
    [
      "a title with no space after the colon",
      "ci:check pull requests",
      "is not a Conventional Commit",
    ],
  ])("fails %s", (_, badTitle, said) => {
    expect(writingProblems({ title: badTitle, body: bodyWith(minimal) }).join("\n")).toContain(
      said,
    );
  });

  test(`fails a body of ${lineLimit} lines or more, leaving out the lines of each closed mermaid chart up to ${chartLineCap}`, () => {
    const filler = (lines: number) => "Text.\n".repeat(lines);
    const spare = lineLimit - bodyWith(minimal).trimEnd().split("\n").length;
    const withScope = (text: string) =>
      bodyWith(minimal).replace("## Scope\n\nText.\n", `## Scope\n\n${text}`);
    const chartOf = (arrows: number, fence = "```") =>
      [
        `${fence}mermaid`,
        "stateDiagram-v2",
        ...Array.from({ length: arrows }, () => "  Open --> Closed: you press close"),
        fence,
      ].join("\n");
    const atLimit = withScope(filler(spare + 1));
    const underLimit = withScope(filler(spare));
    const counted = (body: string) =>
      writingProblems({ title, body }).filter((problem) => problem.includes("lines"));

    expect(atLimit.trimEnd().split("\n").length).toBe(lineLimit);
    expect(counted(atLimit).join("\n")).toContain(`under ${lineLimit} lines`);
    expect(counted(underLimit)).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(30)))).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(30, "~~~")))).toEqual([]);
    expect(counted(inVerification(underLimit, chartOf(chartLineCap)))).toHaveLength(1);
    expect(counted(inVerification(underLimit, "```\na\n```"))).toHaveLength(1);
    expect(counted(inVerification(underLimit, "```mermaid\nnot a diagram\n```"))).toHaveLength(1);
    expect(
      counted(inVerification(underLimit, "~~~\n```mermaid\nstateDiagram-v2\n```\n~~~")),
    ).toHaveLength(1);
    expect(counted(`${underLimit}\n${"```mermaid\nstateDiagram-v2\n".repeat(1)}`)).toHaveLength(1);
    const fiveCharts = Array.from({ length: 5 }, () => chartOf(50)).join("\n");
    expect(counted(inVerification(underLimit, fiveCharts))).toHaveLength(1);
    const twoCharts = Array.from({ length: 2 }, () => chartOf(50)).join("\n");
    expect(counted(inVerification(underLimit, twoCharts))).toEqual([]);
    expect(chartLinesCap).toBeGreaterThanOrEqual(2 * 53);
    const withFrontmatter = chartOf(30).replace("mermaid\n", "mermaid\n---\ntitle: Tabs\n---\n");
    const withInit = chartOf(30).replace(
      "mermaid\n",
      "mermaid\n%%{init: {'theme': 'neutral'}}%%\n",
    );
    expect(counted(inVerification(underLimit, withFrontmatter))).toEqual([]);
    expect(counted(inVerification(underLimit, withInit))).toEqual([]);
    const withLongInit = chartOf(30).replace(
      "mermaid\n",
      "mermaid\n%%{\n  init: { 'theme': 'neutral' }\n}%%\n",
    );
    expect(counted(inVerification(underLimit, withLongInit))).toEqual([]);
  });
});

test(
  "the images leave the line count, up to linesPerImage lines for each",
  { tags: ["rule:pull-request-body-shows-images"] },
  () => {
    const image = "![Tabs, before and after](https://example.com/Tabs.png?raw=true)";
    const imagesOf = (...lines: string[]) => [imagesStart, "", ...lines, "", imagesEnd].join("\n");
    const room = lineLimit - 1 - bodyWith(minimal).trimEnd().split("\n").length;
    const full = bodyWith(minimal).replace("Text.\n", `Text.\n${"Text.\n".repeat(room)}`);
    const text = (lines: number) => Array.from({ length: lines }, () => "Text.");
    const shot = [...text(linesPerImage - 6), image];

    expect(problems(`${full}${imagesOf(...shot, ...shot)}`)).toEqual([]);
    expect(problems(`${full}${imagesOf(...text(linesPerImage), image)}`)).toEqual([
      expect.stringContaining("lines"),
    ]);
  },
);

describe("the Specification section of a pull request", () => {
  const asks =
    "Say in it, in Japanese and in the words of someone who uses the library, what they can now do: one bullet per feature, each with an example call or a sentence about what the screen shows.";
  const sections = ["Why", "What changed", "Specification", "Scope", "Verification"];
  const specified = bodyWith(sections).replace(
    "## Specification\n\nText.\n",
    '## Specification\n\n- `createField({ initialValue: "" })` で 1 つの入力欄を作れます。\n',
  );

  test(
    "holds a line of prose outside code spans",
    { tags: ["rule:pull-request-text-one-minute"] },
    () => {
      const onlyCode = specified.replace(
        /## Specification\n\n.*\n/,
        "## Specification\n\n- `createField()`\n<!-- 例 -->\n\n```ts\ncreateField();\n```\n",
      );

      expect(writingProblems({ title, body: specified })).toEqual([]);
      expect(writingProblems({ title, body: onlyCode })).toEqual([
        `The "## Specification" section has no line of prose outside code spans. ${asks}`,
      ]);
    },
  );
});

describe("the hard words of a pull request", () => {
  const unexplained = (word: string, sentence: string) =>
    `The body uses "${word}" in the sentence "${sentence}" without saying what it means. Write the plain word, or explain it in the same sentence: in parentheses right after it, after a dash, or with つまり or すなわち, or put it in parentheses right after the plain words. Only the first use of each word that scripts/pull-request-jargon.ts lists needs this.`;
  const inScope = (text: string) =>
    writingProblems({
      title,
      body: bodyWith(minimal).replace("## Scope\n\nText.\n", `## Scope\n\n${text}\n`),
    });

  test(
    "asks the first use of each listed word to be glossed in its own sentence, outside code spans, links and fenced code",
    { tags: ["rule:pull-request-jargon-glossed"] },
    () => {
      expect(inScope("値は store に入ります。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("- Case: 値を消す → store は空になり、入れ物（箱）は残る")).toEqual([
        unexplained("store", "- Case: 値を消す → store は空になり、入れ物（箱）は残る"),
      ]);
      expect(inScope("[store](./docs/store.md) を使います。")).toEqual([
        unexplained("store", "[store](…) を使います。"),
      ]);
      expect(inScope("It reads the store.")).toEqual([unexplained("store", "It reads the store.")]);
      expect(inScope("### Store\n\n値は store に入ります。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("値は store に入ります。入れ物（箱）です。")).toEqual([
        unexplained("store", "値は store に入ります。"),
      ]);
      expect(inScope("store に入ります。store（入れ物）は消えます。")).toEqual([
        unexplained("store", "store に入ります。"),
      ]);
      expect(
        inScope("A Provider wraps it. The run was Superseded. Resuming waits. A one-shot skip."),
      ).toEqual([
        unexplained("Superseded", "The run was Superseded."),
        unexplained("one-shot", "A one-shot skip."),
        unexplained("Provider", "A Provider wraps it."),
        unexplained("Resuming", "Resuming waits."),
      ]);
      for (const glossed of [
        "値は store（値の入れ物）に入ります。store は消えます。",
        "値は値の入れ物（store）に入ります。",
        "The kernel — the pure step function — runs once.",
        "The shim - a thin wrapper - calls it.",
        "値は store、つまり値の入れ物に入ります。",
        "値は store すなわち値の入れ物に入ります。",
        "`createStore` と `FormProvider` と FormProvider と verify-store を使います。",
        "[the docs](https://example.com/store/snapshot) を読みます。",
        "```ts\nconst store = createStore();\n```",
        "- See [docs](./docs/snapshot.md).",
        "- createStore を solid-js/store から読めるようになった。",
        "src/store.ts",
        "### Store\n\n#### The kernel\n\n   ###### Snapshot",
        ".snapshot/ と mirror.d.ts と ../island と shim/ を足しました。",
      ]) {
        expect(inScope(glossed)).toEqual([]);
      }
    },
  );
});

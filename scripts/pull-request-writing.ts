import { jargon } from "#/scripts/pull-request-jargon.ts";
import { shownCasesOf } from "#/scripts/pull-request-cases.ts";
import {
  type Markdown,
  outsideCodeSpans,
  parseMarkdown,
  sectionNamed,
} from "#/scripts/markdown.ts";
import {
  evidenceMarker,
  hasProse,
  imagesBlockOf,
  imagesEnd,
  imagesStart,
  isChart,
} from "#/scripts/pull-request-text.ts";

type PullRequestText = { title: string; body: string };

export const lineLimit = 80;
export const chartLineCap = 60;
export const chartLinesCap = 120;
export const linesPerImage = 20;
export const specificationAsks =
  "Say in it, in Japanese and in the words of someone who uses the library, what they can now do: one bullet per feature, each with an example call or a sentence about what the screen shows.";
const conventionalTitle =
  /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()\s][^()]*\))?!?: \S/;

function titleProblems(title: string): string[] {
  return conventionalTitle.test(title)
    ? []
    : [
        `The title "${title}" is not a Conventional Commit. Write it as type(scope): subject, with a type such as feat, fix, docs, test, build, ci or refactor.`,
      ];
}

function specificationProblems(markdown: Markdown): string[] {
  const specification = sectionNamed(markdown, "Specification");
  return specification === undefined || specification.prose.some(hasProse)
    ? []
    : [
        `The "## Specification" section has no line of prose outside code spans. ${specificationAsks}`,
      ];
}

const deeperHeading = /^ {0,3}#{3,6}(?:\s|$)/;
const linkTarget = /\]\([^)]*\)/g;
const url = /https?:\/\/\S+/g;
const sentenceEnd = /(?<=[。！？])|(?<=[.!?])\s+/;
const glossAfter = /^\s*(?:[(（—–―-]|[、,]?\s*(?:つまり|すなわち))/;
const openedBefore = /[(（]\s*$/;
const closedAfter = /^\s*[)）]/;

function wordPattern(word: string): RegExp {
  const forms = [
    `${RegExp.escape(word)}(?:s|es|d|ed|ing)?`,
    ...(word.endsWith("e") ? [`${RegExp.escape(word.slice(0, -1))}ing`] : []),
  ];
  return new RegExp(`(?<![\\w./-])(?:${forms.join("|")})(?![\\w/-]|\\.[\\w/])`, "i");
}

function isGlossed(sentence: string, { index, 0: word }: RegExpExecArray): boolean {
  const before = sentence.slice(0, index);
  const after = sentence.slice(index + word.length);
  return glossAfter.test(after) || (openedBefore.test(before) && closedAfter.test(after));
}

function jargonProblems({ sections }: Markdown): string[] {
  const sentences = sections.flatMap(({ prose }) =>
    prose
      .filter((line) => !deeperHeading.test(line))
      .flatMap((line) =>
        outsideCodeSpans(line).replace(linkTarget, "](…)").replace(url, "…").split(sentenceEnd),
      ),
  );
  return jargon.flatMap((word) => {
    const pattern = wordPattern(word);
    for (const sentence of sentences) {
      const found = pattern.exec(sentence);
      if (found !== null) {
        return isGlossed(sentence, found)
          ? []
          : [
              `The body uses "${found[0]}" in the sentence "${sentence.trim()}" without saying what it means. Write the plain word, or explain it in the same sentence: in parentheses right after it, after a dash, or with つまり or すなわち, or put it in parentheses right after the plain words. Only the first use of each word that scripts/pull-request-jargon.ts lists needs this.`,
            ];
      }
    }
    return [];
  });
}

const evidenceBlockStart = /^<!-- evidence-video:sha=[0-9a-f]{7,40} name=[\w.-]+ -->$/;
const evidenceAsset = /^https:\/\/github\.com\/user-attachments\/assets\/[\w-]+$/;
const evidenceBlockEnd = "<!-- /evidence-video -->";

function isEvidenceBlock(lines: readonly string[], at: number): boolean {
  return (
    evidenceBlockStart.test(lines[at].trim()) &&
    lines[at + 1]?.trim() === "" &&
    evidenceAsset.test(lines[at + 2]?.trim() ?? "") &&
    lines[at + 3]?.trim() === "" &&
    lines[at + 4]?.trim() === evidenceBlockEnd
  );
}

const evidenceBlockLines = 5;
const evidenceBlocksCap = 4;

function evidenceLines(lines: readonly string[]): number {
  const markers = lines.filter((line) => line.trim() === evidenceMarker).length;
  const blocks = lines.filter((_, at) => isEvidenceBlock(lines, at)).length;
  return markers + Math.min(blocks, evidenceBlocksCap) * evidenceBlockLines;
}

function lengthProblems(markdown: Markdown): string[] {
  const { blocks, lines } = markdown;
  const uncounted = Math.min(
    blocks
      .filter(isChart)
      .reduce((sum, block) => sum + Math.min(block.lines.length + 2, chartLineCap), 0),
    chartLinesCap,
  );
  const block = imagesBlockOf(markdown);
  const imageLines = Math.min(block.lines, block.images * linesPerImage);
  const caseLines = shownCasesOf(markdown).reduce(
    (sum, { evidenceLines: held }) => sum + Math.min(held, linesPerImage),
    0,
  );
  const counted = lines.length - uncounted - evidenceLines(lines) - imageLines - caseLines;
  return counted < lineLimit
    ? []
    : [
        `The body has ${counted} lines, not counting up to ${chartLineCap} lines of each mermaid chart and ${chartLinesCap} of all of them, the evidence-video marker, up to ${evidenceBlocksCap} blocks of ${evidenceBlockLines} lines in the shape the owner's bot writes, or up to ${linesPerImage} lines for each image between ${imagesStart} and ${imagesEnd} and for the images and explanations under each case line. Keep it a one-minute briefing under ${lineLimit} lines, and keep the history of each review round in the coordinator's private notes.`,
      ];
}

const numberedItems = /[(（]1[)）].*[(（]2[)）]/;

function numberedItemProblems({ sections }: Markdown): string[] {
  return sections.flatMap(({ prose, proseKinds }) =>
    prose
      .filter((line, at) => proseKinds[at] === "text" && numberedItems.test(outsideCodeSpans(line)))
      .map((line) => {
        const trimmed = line.trim();
        const shown = trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed;
        return `The line "${shown}" numbers its items in parentheses inside one paragraph. Write each as its own list item, "- **<short name>**: …", so a reader can check one at a time.`;
      }),
  );
}

export function writingProblems({ title, body }: PullRequestText): string[] {
  const markdown = parseMarkdown(body.trimEnd());
  return [
    ...titleProblems(title.trim()),
    ...specificationProblems(markdown),
    ...jargonProblems(markdown),
    ...lengthProblems(markdown),
    ...numberedItemProblems(markdown),
  ];
}

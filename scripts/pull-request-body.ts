import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { chartSyntaxProblems } from "#/scripts/mermaid-syntax.ts";
import { holdsPrivateTerm, privateTermsVariable } from "#/scripts/private-text.ts";
import { imagesEnd, imagesStart } from "#/scripts/pull-request-text.ts";
import { handWrittenReviewProblems, recordedReviewLines } from "#/scripts/review-record.ts";
import { specificationAsks, writingProblems } from "#/scripts/pull-request-writing.ts";

const verificationFile = "verification.md";
const headed = (heading: string) => (text: string) => `## ${heading}\n\n${text}`;

type BodyPart = {
  readonly file: string;
  readonly needed: boolean;
  readonly asks?: string;
  readonly laidOut: (text: string, reviews: readonly string[]) => string;
};

const bodyParts: readonly BodyPart[] = [
  { file: "lead.md", needed: false, laidOut: (text) => text },
  { file: "why.md", needed: false, laidOut: headed("Why") },
  { file: "what-changed.md", needed: false, laidOut: headed("What changed") },
  {
    file: "specification.md",
    needed: true,
    asks: specificationAsks,
    laidOut: headed("Specification"),
  },
  { file: "scope.md", needed: true, laidOut: headed("Scope") },
  { file: "tradeoffs.md", needed: false, laidOut: headed("Tradeoffs") },
  { file: "blast-radius.md", needed: false, laidOut: headed("Blast Radius") },
  {
    file: verificationFile,
    needed: true,
    laidOut: (text, reviews) =>
      headed("Verification")([text, reviews.join("\n")].join("\n\n").trimEnd()),
  },
  {
    file: "images.md",
    needed: false,
    laidOut: (text) => `${imagesStart}\n\n${text}\n\n${imagesEnd}`,
  },
];

const names = bodyParts.map(({ file }) => file).join(", ");

type Composed = { readonly body: string; readonly problems: readonly string[] };

export async function composeBody(
  title: string,
  folder: string,
  cwd = process.cwd(),
): Promise<Composed> {
  const entries = readdirSync(folder);
  const texts = new Map(
    entries
      .filter((name) => statSync(join(folder, name)).isFile())
      .map((name) => [
        name,
        readFileSync(join(folder, name), "utf8").replaceAll("\r\n", "\n").trim(),
      ]),
  );
  const known = new Set(bodyParts.map(({ file }) => file));
  const reviews = recordedReviewLines(cwd);
  const written = bodyParts.flatMap(({ file, laidOut }) => {
    const text = texts.get(file) ?? "";
    return text === "" ? [] : [laidOut(text, reviews)];
  });
  const body = `${written.join("\n\n")}\n`;
  return {
    body,
    problems: [
      ...entries
        .filter((name) => !known.has(name) || !texts.has(name))
        .map(
          (name) => `${name} is no part of a body. Each part is a file. The parts are ${names}.`,
        ),
      ...bodyParts
        .filter(({ file, needed }) => needed && (texts.get(file) ?? "") === "")
        .map(({ file, asks }) =>
          [`Every body needs ${file}. Write it in ${folder}.`, asks ?? []].flat().join(" "),
        ),
      ...[...texts]
        .filter(([, text]) => parseMarkdown(text).sections.length > 0)
        .map(
          ([file]) =>
            `${file} holds a heading of level 1 or 2, which would end its section. The command writes the "##" headings, so use "###" or no heading.`,
        ),
      ...[...texts].flatMap(([file, text]) => {
        const { leftOpen } = parseMarkdown(text);
        return leftOpen === undefined
          ? []
          : [`${file} leaves ${leftOpen} open, which would hide every later section. Close it.`];
      }),
      ...handWrittenReviewProblems(
        verificationFile,
        parseMarkdown(headed("Verification")(texts.get(verificationFile) ?? "")).sections.flatMap(
          ({ prose }) => prose,
        ),
      ),
      ...(holdsPrivateTerm(`${title}\n${body}`, process.env)
        ? [`The title or the body holds a term of ${privateTermsVariable}. Take it out.`]
        : []),
      ...writingProblems({ title, body }),
      ...(await chartSyntaxProblems(parseMarkdown(body))),
    ],
  };
}

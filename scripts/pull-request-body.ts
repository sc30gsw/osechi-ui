import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { chartSyntaxProblems } from "#/scripts/mermaid-syntax.ts";
import { imagesEnd, imagesStart } from "#/scripts/pull-request-text.ts";
import { writingProblems } from "#/scripts/pull-request-writing.ts";

const headed = (heading: string) => (text: string) => `## ${heading}\n\n${text}`;

const bodyParts = [
  { file: "lead.md", needed: false, laidOut: (text: string) => text },
  { file: "why.md", needed: false, laidOut: headed("Why") },
  { file: "what-changed.md", needed: false, laidOut: headed("What changed") },
  { file: "specification.md", needed: true, laidOut: headed("Specification") },
  { file: "scope.md", needed: true, laidOut: headed("Scope") },
  { file: "tradeoffs.md", needed: false, laidOut: headed("Tradeoffs") },
  { file: "blast-radius.md", needed: false, laidOut: headed("Blast Radius") },
  { file: "verification.md", needed: true, laidOut: headed("Verification") },
  {
    file: "images.md",
    needed: false,
    laidOut: (text: string) => `${imagesStart}\n\n${text}\n\n${imagesEnd}`,
  },
] as const;

const names = bodyParts.map(({ file }) => file).join(", ");

type Composed = { readonly body: string; readonly problems: readonly string[] };

export async function composeBody(title: string, folder: string): Promise<Composed> {
  const files = readdirSync(folder);
  const texts = new Map(
    files.map((file) => [
      file,
      readFileSync(join(folder, file), "utf8").replaceAll("\r\n", "\n").trim(),
    ]),
  );
  const known = new Set<string>(bodyParts.map(({ file }) => file));
  const written = bodyParts.flatMap(({ file, laidOut }) => {
    const text = texts.get(file) ?? "";
    return text === "" ? [] : [laidOut(text)];
  });
  const body = `${written.join("\n\n")}\n`;
  return {
    body,
    problems: [
      ...files
        .filter((file) => !known.has(file))
        .map((file) => `${file} is no part of a body. The parts are ${names}.`),
      ...bodyParts
        .filter(({ file, needed }) => needed && (texts.get(file) ?? "") === "")
        .map(({ file }) => `Every body needs ${file}. Write it in ${folder}.`),
      ...[...texts]
        .filter(([, text]) =>
          parseMarkdown(text).sections.some(({ level }) => level === 1 || level === 2),
        )
        .map(
          ([file]) =>
            `${file} holds a heading of level 1 or 2, which would end its section. The command writes the "##" headings, so use "###" or no heading.`,
        ),
      ...writingProblems({ title, body }),
      ...(await chartSyntaxProblems(parseMarkdown(body))),
    ],
  };
}

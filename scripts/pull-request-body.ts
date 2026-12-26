import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { chartSyntaxProblems } from "#/scripts/mermaid-syntax.ts";
import { privateTextKinds } from "#/scripts/private-text.ts";
import { imagesEnd, imagesStart } from "#/scripts/pull-request-text.ts";
import { specificationAsks, writingProblems } from "#/scripts/pull-request-writing.ts";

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
  const entries = readdirSync(folder, { withFileTypes: true });
  const texts = new Map(
    entries
      .filter((entry) => entry.isFile())
      .map(({ name }) => [
        name,
        readFileSync(join(folder, name), "utf8").replaceAll("\r\n", "\n").trim(),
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
      ...entries
        .filter(({ name }) => !known.has(name))
        .map(({ name }) => `${name} is no part of a body. The parts are ${names}.`),
      ...bodyParts
        .filter(({ file, needed }) => needed && (texts.get(file) ?? "") === "")
        .map(
          ({ file }) =>
            `Every body needs ${file}. Write it in ${folder}.${file === "specification.md" ? ` ${specificationAsks}` : ""}`,
        ),
      ...[...texts]
        .filter(([, text]) => {
          const [next, ...others] = parseMarkdown(`${text}\n\n## Next`).sections;
          return next?.heading !== "Next" || others.length > 0;
        })
        .map(
          ([file]) =>
            `${file} holds a heading of level 1 or 2, or leaves a code block or a comment open, so the next section would not start where it should. Close the block, and use "###" or no heading, since the command writes the "##" ones.`,
        ),
      ...privateTextKinds(`${title}\n${body}`, process.env).map(
        (kind) => `The title or the body holds ${kind}. Take it out.`,
      ),
      ...writingProblems({ title, body }),
      ...(await chartSyntaxProblems(parseMarkdown(body))),
    ],
  };
}

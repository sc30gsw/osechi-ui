import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  featureMapIndex,
  skillDocuments,
  verificationSkillKind,
} from "#/scripts/verification-skills.ts";

export const featureListStart =
  "<!-- `node scripts/feature-index.ts` writes the list from here to the end marker, one link for each feature file beside this one, by its title. -->";
export const featureListEnd = "<!-- End of the written list. -->";

export type FeatureFile = { readonly file: string; readonly text: string };

type WrittenIndex = { readonly index: string } | { readonly problem: string } | undefined;

export function featureFilesOf(skill: string): FeatureFile[] {
  return skillDocuments(skill, "features/*.md")
    .filter(({ file }) => file !== featureMapIndex)
    .map(({ file, text }) => ({ file: file.slice("features/".length), text }));
}

export function featureList(features: readonly FeatureFile[]): string[] {
  return [...features]
    .sort((one, other) => (one.file < other.file ? -1 : 1))
    .map(({ file, text }) => {
      const title = parseMarkdown(text).sections.find(({ level }) => level === 1)?.heading;
      if (title === undefined)
        throw new Error(`features/${file}: start the feature file with an H1 title.`);
      return `- [${title}](./${file})`;
    });
}

export function withFeatureList(index: string, list: readonly string[]): WrittenIndex {
  const lines = index.split(/\r?\n/);
  const start = lines.indexOf(featureListStart);
  const end = lines.indexOf(featureListEnd, start + 1);
  if (start === -1 && end === -1) return undefined;
  if (start === -1) return { problem: `start the written list with the line ${featureListStart}` };
  if (end === -1) return { problem: `end the written list with the line ${featureListEnd}` };
  const lineBreak = index.includes("\r\n") ? "\r\n" : "\n";
  return {
    index: [...lines.slice(0, start + 1), ...list, ...lines.slice(end)].join(lineBreak),
  };
}

if (import.meta.main) {
  const skills = process.argv[2] ?? join(repositoryRoot, ".agents/skills");
  for (const name of readdirSync(skills)) {
    const skill = join(skills, name);
    if (verificationSkillKind(skill) !== "app") continue;
    const path = join(skill, featureMapIndex);
    const index = readFileSync(path, "utf8");
    const written = withFeatureList(index, featureList(featureFilesOf(skill)));
    if (written === undefined) continue;
    if ("problem" in written) {
      process.stderr.write(`${name}/${featureMapIndex}: ${written.problem}\n`);
      process.exitCode = 1;
      continue;
    }
    writeFileSync(path, written.index);
    process.stdout.write(
      `${name}/${featureMapIndex}: ${written.index === index ? "unchanged" : "written"}\n`,
    );
  }
}

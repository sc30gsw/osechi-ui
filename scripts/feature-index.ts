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

type FeatureFile = { readonly file: string; readonly text: string };

export function featureList(features: readonly FeatureFile[]): string {
  return [...features]
    .sort((one, other) => (one.file < other.file ? -1 : 1))
    .map(({ file, text }) => {
      const title = parseMarkdown(text).sections.find(({ level }) => level === 1)?.heading;
      if (title === undefined)
        throw new Error(`features/${file}: start the feature file with an H1 title.`);
      return `- [${title}](./${file})\n`;
    })
    .join("");
}

export function withFeatureList(index: string, list: string): string | undefined {
  const marker = index.indexOf(`${featureListStart}\n`);
  const start = marker + featureListStart.length + 1;
  const end = index.indexOf(`${featureListEnd}\n`, start);
  if (marker === -1 || end === -1) return undefined;
  return index.slice(0, start) + list + index.slice(end);
}

function featureFilesOf(skill: string): FeatureFile[] {
  return skillDocuments(skill, "features/*.md")
    .filter(({ file }) => file !== featureMapIndex)
    .map(({ file, text }) => ({ file: file.slice("features/".length), text }));
}

if (import.meta.main) {
  const skills = join(repositoryRoot, ".agents/skills");
  for (const name of readdirSync(skills)) {
    const skill = join(skills, name);
    if (verificationSkillKind(skill) !== "app") continue;
    const path = join(skill, featureMapIndex);
    const index = readFileSync(path, "utf8");
    const written = withFeatureList(index, featureList(featureFilesOf(skill)));
    if (written === undefined) continue;
    writeFileSync(path, written);
    process.stdout.write(
      `${name}/${featureMapIndex}: ${written === index ? "unchanged" : "written"}\n`,
    );
  }
}

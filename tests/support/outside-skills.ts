import { outsideSkills } from "#/scripts/package-skills.ts";

const outsideFolders = outsideSkills().map(({ name }) => `.agents/skills/${name}/`);

export function isOutsideSkillFile(path: string): boolean {
  return outsideFolders.some((folder) => path.startsWith(folder));
}

import { vendorSkill } from "#/scripts/package-skills.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const [name, repository] = process.argv.slice(2);
if (name === undefined) {
  console.error("usage: node scripts/vendor-skill.ts <skill> [<repository url>]");
  process.exitCode = 2;
} else {
  console.log(`${name}: ${vendorSkill(repositoryRoot, name, repository)}`);
}

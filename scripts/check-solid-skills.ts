import { repositoryRoot } from "#/scripts/repository.ts";
import { solidSkillsBehind, solidSkillsSource } from "#/scripts/solid-skills.ts";

const behind = solidSkillsBehind(repositoryRoot);

if (behind.length > 0) {
  console.error(behind.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Every skill vendored from ${solidSkillsSource} is as its newest commit has it.`);
}

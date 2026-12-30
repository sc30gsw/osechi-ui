import { existsSync, lstatSync, readlinkSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  claudeSkills,
  copyScript,
  kitSkillNames,
  kitSkillSource,
  sharedSkills,
  writtenForOneAgent,
} from "#/scripts/agent-kit.ts";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";
import { folderHash } from "#/scripts/package-skills.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

test(`each skill the kit ships sits in ${sharedSkills} exactly as the kit ships it, linked from ${claudeSkills}, as ${copyScript} copies it`, () => {
  const problems = kitSkillNames(repositoryRoot).flatMap((name) => {
    const copy = join(repositoryRoot, sharedSkills, name);
    const link = join(repositoryRoot, claudeSkills, name);
    return [
      ...(existsSync(copy) &&
      folderHash(copy) === folderHash(join(repositoryRoot, kitSkillSource, name))
        ? []
        : [`${sharedSkills}/${name}: it is not what the kit ships. Run node ${copyScript}.`]),
      ...(existsSync(link) &&
      lstatSync(link).isSymbolicLink() &&
      readlinkSync(link) === `../../${sharedSkills}/${name}`
        ? []
        : [
            `${claudeSkills}/${name}: make it a link to ../../${sharedSkills}/${name}. Run node ${copyScript}.`,
          ]),
    ];
  });

  expect(kitSkillNames(repositoryRoot).length).toBeGreaterThan(0);
  expect(problems).toEqual([]);
});

test(
  "no command, hook or rule file written for one agent is in the repository, committed or not",
  { tags: ["rule:what-solid2-agent-kit-installs"] },
  () => {
    const found = pathsIn(
      git([
        "-C",
        repositoryRoot,
        "ls-files",
        "-z",
        "--cached",
        "--others",
        "--exclude-standard",
        "--",
        ...writtenForOneAgent,
      ]),
    ).map(
      (path) =>
        `${path}: it is written for one agent. Hold its rule with a check every agent runs, or in a skill under ${sharedSkills}.`,
    );

    expect(found).toEqual([]);
  },
);

const whereAPluginIsInstalled = "plugins[/]cache[/]|[.](claude|cursor)[/]plugins[/]";
const whichReleaseOfAPlugin = "pstack[/@ ]v?[0-9]+[.][0-9]+[.][0-9]+";

function pluginInstallsNamedIn(root: string, env: NodeJS.ProcessEnv = process.env): string[] {
  const found = gitRun(
    [
      "-C",
      root,
      "grep",
      "--no-color",
      "--line-number",
      "-I",
      "--untracked",
      "-E",
      `${whereAPluginIsInstalled}|${whichReleaseOfAPlugin}`,
    ],
    { env },
  );
  expect([0, 1], found.stderr).toContain(found.status);
  return found.stdout
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => line.split(":").slice(0, 2).join(":"));
}

test(
  "no file in the repository, committed or not, names where a plugin is installed or which release of it runs",
  { tags: ["rule:file-repository-committed-names"] },
  () => {
    expect(
      pluginInstallsNamedIn(repositoryRoot).map(
        (place) =>
          `${place}: it names where a plugin is installed or which release of it runs, and both change with each install. Name the plugin's skill by name instead, as open-pull-request says.`,
      ),
    ).toEqual([]);
  },
);

test("the plugin-install scan reports a plain path and line whatever colours the git config asks for", async () => {
  await inTemporaryTree({ "notes.md": `plain\n${join(".cursor", "plugins", "x")}\n` }, (root) => {
    gitInScratchRepository(root, ["init", "-q"]);

    expect(
      pluginInstallsNamedIn(root, {
        ...process.env,
        GIT_CONFIG_COUNT: "1",
        GIT_CONFIG_KEY_0: "color.ui",
        GIT_CONFIG_VALUE_0: "always",
      }),
    ).toEqual(["notes.md:2"]);
  });
});

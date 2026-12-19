import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, expect, test } from "vite-plus/test";
import {
  approvedSkills,
  outsideSkills,
  linkProblems,
  type PackageSkill,
  reviewedHashes,
  reviewedSkillsFile,
  reviewProblems,
  skillDirectories,
  lockHashOf,
  vendoredSkillProblems,
  vendorScript,
  VendorRefusal,
  vendorSkill,
} from "#/scripts/package-skills.ts";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot, workflowFiles, workspaceFile } from "#/tests/support/workspace.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const aCommit = "0123456789abcdef0123456789abcdef01234567";
const packageSkillIgnoreFile = ".gitignore";
const skillFolders = skillDirectories.join(" and ");
const installed = existsSync(join(repositoryRoot, "node_modules/.modules.yaml"));
const packageSkillCheck = "scripts/check-package-skills.ts";
const plainNodeTimeout = 30_000;
const testsPickedByTitle = /\bvp test\b.*\s(?:-t|--testNamePattern)\b/;
const skill: PackageSkill = { pack: "a-package", name: "a-skill" };
const skillText = "---\nname: a-skill\n---\nRead me.\n";
const recordedHash = /record its hash, ([0-9a-f]{64}),/;
const temporary: string[] = [];

afterEach(() => {
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true });
});

function checkoutWithSkill(files: Record<string, string>): { root: string; skill: string } {
  const root = mkdtempSync(join(tmpdir(), "package-skills-"));
  const folder = join(root, "node_modules", skill.pack, "skills", skill.name);
  temporary.push(root);
  for (const [path, text] of Object.entries({ "SKILL.md": skillText, ...files })) {
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), text);
  }
  for (const directory of skillDirectories) {
    mkdirSync(join(root, directory), { recursive: true });
    symlinkSync(folder, join(root, directory, skill.name));
  }
  return { root, skill: folder };
}

function problemsWith(root: string, hash?: string): string[] {
  return linkProblems(
    root,
    [skill],
    hash === undefined ? {} : { [skill.pack]: { [skill.name]: hash } },
  );
}

function hashOf(root: string): string {
  const hash = recordedHash.exec(problemsWith(root).join("\n"))?.[1];
  if (hash === undefined) throw new Error("The check names no hash to record.");
  return hash;
}

test("an approved skill passes with the hash the check tells you to record, and fails once a file of it changes, a hidden one included", () => {
  const { root, skill: folder } = checkoutWithSkill({ "notes/more.md": "More." });
  const reviewed = hashOf(root);

  expect(problemsWith(root, reviewed)).toEqual([]);
  mkdirSync(join(folder, ".hooks"));
  writeFileSync(join(folder, ".hooks/run.md"), "Run this.");
  expect(problemsWith(root, reviewed)).toEqual(
    skillDirectories.map((directory) =>
      expect.stringContaining(
        `${directory}/${skill.name}: ${skill.pack} changed the files of this skill`,
      ),
    ),
  );
});

test("a skill with no reviewed hash, a link no approval names, and an approved skill pnpm has not linked each fail", () => {
  const { root } = checkoutWithSkill({});
  const [directory] = skillDirectories;

  expect(problemsWith(root)[0]).toContain("ships this skill with no reviewed hash");
  expect(linkProblems(root, [], {})[0]).toBe(
    `${directory}/${skill.name}: it links a package skill that ${workspaceFile} does not approve. Remove the link, or read the skill and approve it there by name.`,
  );
  expect(linkProblems(root, [{ pack: skill.pack, name: "another" }], {})).toContain(
    `${directory}/another: pnpm has not linked ${skill.pack}'s skill another here. Run vp install.`,
  );
});

test("the hash tells where one file ends and the next begins: a file whose text holds another's path and text is not those two files", () => {
  const one = checkoutWithSkill({ a: "X\0b\0Y" });
  const two = checkoutWithSkill({ a: "X", b: "Y" });

  expect(hashOf(one.root)).not.toBe(hashOf(two.root));
});

test("a symbolic link inside a skill fails, to a file or a folder, and nothing is read through it", () => {
  const { root, skill: folder } = checkoutWithSkill({});
  const outside = join(root, "outside");
  mkdirSync(outside);
  symlinkSync(outside, join(outside, "back"));
  writeFileSync(join(outside, "secret.md"), "Not part of the skill.");
  symlinkSync(outside, join(folder, "more"));
  symlinkSync(join(outside, "secret.md"), join(folder, "secret.md"));
  const [directory] = skillDirectories;

  expect(problemsWith(root).filter((problem) => problem.startsWith(directory))).toEqual([
    expect.stringContaining(
      `${directory}/${skill.name}/more: ${skill.pack} ships a symbolic link here`,
    ),
    expect.stringContaining(
      `${directory}/${skill.name}/secret.md: ${skill.pack} ships a symbolic link here`,
    ),
  ]);
});

test("a named pipe inside a skill fails like a symbolic link, without being opened", () => {
  const { root, skill: folder } = checkoutWithSkill({});
  spawnSync("mkfifo", [join(folder, "pipe")]);
  const [directory] = skillDirectories;

  expect(problemsWith(root).filter((problem) => problem.startsWith(directory))).toEqual([
    expect.stringContaining(`${directory}/${skill.name}/pipe: ${skill.pack} ships a symbolic link`),
  ]);
});

test("a skill whose SKILL.md is a symbolic link fails without being read", () => {
  const { root, skill: folder } = checkoutWithSkill({});
  rmSync(join(folder, "SKILL.md"));
  symlinkSync(join(root, "nowhere.md"), join(folder, "SKILL.md"));
  const [directory] = skillDirectories;

  expect(problemsWith(root).filter((problem) => problem.startsWith(directory))).toEqual([
    expect.stringContaining(
      `${directory}/${skill.name}/SKILL.md: ${skill.pack} ships a symbolic link here`,
    ),
  ]);
});

test(`${reviewedSkillsFile} records a reviewed hash for exactly the package skills ${workspaceFile} approves`, () => {
  expect(reviewProblems(approvedSkills(), reviewedHashes())).toEqual([]);
  expect(reviewProblems([skill], { [skill.pack]: { another: "0" } })).toEqual([
    `${reviewedSkillsFile}: record the reviewed hash of ${skill.pack} ${skill.name}, which ${workspaceFile} approves.`,
    `${reviewedSkillsFile}: remove ${skill.pack} another, which ${workspaceFile} does not approve.`,
  ]);
});

test("every skill skills-lock.json vendors has its SKILL.md, a link from .claude/skills, the files whose hash the lock records and, where an installed package ships it too, the package's files", () => {
  expect(vendoredSkillProblems(repositoryRoot)).toEqual([]);
});

test(
  "a vendored skill without its SKILL.md, without its link, with a file the lock's hash does not hold, or unlike the copy its package ships, fails",
  {
    tags: [
      "rule:skill-outside-repository-one",
      "rule:solid2-agent-kit-solid-2-skill",
      "rule:week-project-runs-vp",
    ],
  },
  async () => {
    const skill = { "SKILL.md": skillText, "references/more.md": "More." };
    const folder = (name: string, files: Record<string, string>) =>
      Object.fromEntries(
        Object.entries(files).map(([path, text]) => [`.agents/skills/${name}/${path}`, text]),
      );
    await inTemporaryTree(
      {
        ...folder("kept", skill),
        ...folder("unlinked", skill),
        ...folder("edited", skill),
        ...folder("shipped", skill),
        ...folder("drifted", skill),
        ...folder("matching", skill),
        ".agents/skills/gone/references/more.md": "More.",
        "node_modules/e2e/skills/shipped/SKILL.md": `${skillText}Another release.\n`,
        "node_modules/e2e/skills/shipped/references/more.md": "More.",
        "packages/core/node_modules/@ui-sdk/core/skills/drifted/SKILL.md": `${skillText}Another release.\n`,
        "packages/core/node_modules/@ui-sdk/core/skills/drifted/references/more.md": "More.",
        "packages/core/node_modules/@ui-sdk/core/skills/matching/SKILL.md": skillText,
        "packages/core/node_modules/@ui-sdk/core/skills/matching/references/more.md": "More.",
      },
      (root) => {
        const hash = lockHashOf(join(root, ".agents/skills/kept"));
        const lock = (source: string) => ({
          source,
          commit: aCommit,
          skillPath: "skills/x/SKILL.md",
          computedHash: hash,
        });
        writeFileSync(
          join(root, "skills-lock.json"),
          JSON.stringify({
            skills: {
              kept: lock("someone/skills"),
              unlinked: lock("someone/skills"),
              edited: lock("someone/skills"),
              shipped: lock("e2e-inc/e2e"),
              drifted: lock("vercel-labs/ui"),
              matching: lock("vercel-labs/ui"),
              gone: lock("someone/skills"),
            },
          }),
        );
        mkdirSync(join(root, ".claude/skills"), { recursive: true });
        for (const name of ["kept", "edited", "shipped", "drifted", "matching", "gone"]) {
          symlinkSync(`../../.agents/skills/${name}`, join(root, ".claude/skills", name));
        }
        writeFileSync(join(root, ".agents/skills/edited/references/more.md"), "Edited.");

        expect(vendoredSkillProblems(root)).toEqual([
          ".claude/skills/unlinked: make it a symbolic link to ../../.agents/skills/unlinked.",
          expect.stringContaining(".agents/skills/edited: its files hash to"),
          expect.stringContaining(
            ".agents/skills/shipped: it differs from the copy the installed e2e package ships",
          ),
          expect.stringContaining(
            ".agents/skills/drifted: it differs from the copy the installed @ui-sdk/core package ships",
          ),
          `.agents/skills/gone: skills-lock.json vendors this skill, but its SKILL.md is missing. Run node scripts/vendor-skill.ts gone, which copies the skill from someone/skills at ${aCommit}, the commit skills-lock.json records, and records its hash.`,
        ]);
      },
    );
  },
);

test("a file git ignores inside a vendored skill, such as the one a file manager leaves, does not change the skill's hash", async () => {
  await inTemporaryTree(
    {
      ".agents/skills/kept/SKILL.md": skillText,
      ".agents/skills/kept/references/more.md": "More.",
    },
    (root) => {
      const hash = lockHashOf(join(root, ".agents/skills/kept"));
      writeFileSync(
        join(root, "skills-lock.json"),
        JSON.stringify({
          skills: {
            kept: {
              source: "someone/skills",
              commit: aCommit,
              skillPath: "skills/kept/SKILL.md",
              computedHash: hash,
            },
          },
        }),
      );
      mkdirSync(join(root, ".claude/skills"), { recursive: true });
      symlinkSync("../../.agents/skills/kept", join(root, ".claude/skills/kept"));
      gitInScratchRepository(root, ["init", "-q"]);
      gitInScratchRepository(root, ["add", "."]);
      gitInScratchRepository(root, ["commit", "-q", "-m", "Vendor kept"]);
      writeFileSync(join(root, ".git/info/exclude"), ".DS_Store\n");
      writeFileSync(join(root, ".agents/skills/kept/.DS_Store"), "Left by a file manager.");

      expect(vendoredSkillProblems(root)).toEqual([]);
    },
  );
});

test("the step a failed vendored-skill check names restores the files of the commit skills-lock.json records, not the newest upstream, and the hash it records then passes the check", async () => {
  await inTemporaryTree(
    {
      "upstream/skills/kept/SKILL.md": skillText,
      "upstream/skills/kept/references/more.md": "The pinned release.",
      "vendored/.agents/skills/kept/SKILL.md": skillText,
      "vendored/.agents/skills/kept/references/more.md": "Edited by hand.",
    },
    (root) => {
      const upstream = join(root, "upstream");
      gitInScratchRepository(upstream, ["init", "-q"]);
      gitInScratchRepository(upstream, ["add", "."]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Release"]);
      const pinned = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
      writeFileSync(join(upstream, "skills/kept/references/more.md"), "A later change.");
      gitInScratchRepository(upstream, ["commit", "-q", "-am", "After the release"]);
      const vendored = join(root, "vendored");
      const entry = { source: "someone/skills", commit: pinned, skillPath: "skills/kept/SKILL.md" };
      writeFileSync(
        join(vendored, "skills-lock.json"),
        JSON.stringify({ skills: { kept: { ...entry, computedHash: "0" } } }),
      );
      const problems = vendoredSkillProblems(vendored);

      expect(problems).toContainEqual(expect.stringContaining(`Run node ${vendorScript} kept`));
      vendorSkill(vendored, "kept", upstream);
      expect(vendoredSkillProblems(vendored)).toEqual([]);
      expect(readFileSync(join(vendored, ".agents/skills/kept/references/more.md"), "utf8")).toBe(
        "The pinned release.",
      );
    },
  );
});

test("a lock entry with no full commit, or with a ref beside its commit that is not the commit, is refused by the check and by the vendoring step, which says why without a stack trace", async () => {
  const entry = { source: "someone/skills", skillPath: "skills/kept/SKILL.md", computedHash: "0" };
  await inTemporaryTree(
    {
      "skills-lock.json": JSON.stringify({
        skills: {
          floating: { ...entry, ref: "main" },
          moved: { ...entry, ref: "main", commit: aCommit },
          short: { ...entry, commit: aCommit.slice(0, 7) },
        },
      }),
    },
    (root) => {
      expect(vendoredSkillProblems(root)).toEqual([
        expect.stringContaining("records no full commit for floating"),
        expect.stringContaining('gives moved the ref "main" beside the commit'),
        expect.stringContaining("records no full commit for short"),
      ]);
      expect(() => vendorSkill(root, "floating")).toThrow(VendorRefusal);
    },
  );
  const refused = spawnSync(process.execPath, [vendorScript, "no-such-skill"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  expect(refused.status).toBe(2);
  expect(refused.stderr.trim()).toBe("skills-lock.json vendors no skill named no-such-skill.");
});

test("inside a git repository, the hash the vendoring step records is the hash the check computes, before and after the new files are added, when the release adds a file, drops another and ships one the repository ignores", async () => {
  await inTemporaryTree(
    {
      "upstream/skills/kept/SKILL.md": skillText,
      "upstream/skills/kept/references/old.md": "Dropped by the release.",
      "vendored/.agents/skills/kept/SKILL.md": skillText,
      "vendored/.agents/skills/kept/references/old.md": "Dropped by the release.",
    },
    (root) => {
      const upstream = join(root, "upstream");
      gitInScratchRepository(upstream, ["init", "-q"]);
      gitInScratchRepository(upstream, ["add", "."]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Before"]);
      rmSync(join(upstream, "skills/kept/references/old.md"));
      writeFileSync(join(upstream, "skills/kept/references/new.md"), "Added by the release.");
      writeFileSync(
        join(upstream, "skills/kept/references/build.tmp"),
        "A file this repository ignores.",
      );
      gitInScratchRepository(upstream, ["add", "-A"]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Release"]);
      const release = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
      const vendored = join(root, "vendored");
      const entry = {
        source: "someone/skills",
        commit: release,
        skillPath: "skills/kept/SKILL.md",
      };
      writeFileSync(
        join(vendored, "skills-lock.json"),
        JSON.stringify({ skills: { kept: { ...entry, computedHash: "0" } } }),
      );
      mkdirSync(join(vendored, ".claude/skills"), { recursive: true });
      symlinkSync("../../.agents/skills/kept", join(vendored, ".claude/skills/kept"));
      gitInScratchRepository(vendored, ["init", "-q"]);
      writeFileSync(join(vendored, ".git/info/exclude"), "*.tmp\n");
      gitInScratchRepository(vendored, ["add", "."]);
      gitInScratchRepository(vendored, ["commit", "-q", "-m", "Vendor the earlier release"]);

      vendorSkill(vendored, "kept", upstream);
      expect(vendoredSkillProblems(vendored)).toEqual([]);
      gitInScratchRepository(vendored, ["add", "-A"]);
      expect(vendoredSkillProblems(vendored)).toEqual([]);
      gitInScratchRepository(vendored, ["commit", "-q", "-m", "Vendor the release"]);
      expect(vendoredSkillProblems(vendored)).toEqual([]);
    },
  );
});

test("inside a git repository, the vendoring step refuses to replace a skill folder that holds uncommitted, untracked or ignored files, leaving them untouched", async () => {
  await inTemporaryTree(
    {
      "upstream/skills/kept/SKILL.md": skillText,
      "upstream/skills/kept/references/more.md": "Upstream.",
      "vendored/.agents/skills/kept/SKILL.md": skillText,
      "vendored/.agents/skills/kept/references/more.md": "Committed.\n",
      "vendored/.gitattributes": "* text=auto\n",
    },
    (root) => {
      const upstream = join(root, "upstream");
      gitInScratchRepository(upstream, ["init", "-q"]);
      gitInScratchRepository(upstream, ["add", "."]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Release"]);
      const pinned = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
      const vendored = join(root, "vendored");
      const lockText = JSON.stringify({
        skills: {
          kept: {
            source: "someone/skills",
            commit: pinned,
            skillPath: "skills/kept/SKILL.md",
            computedHash: "0",
          },
        },
      });
      writeFileSync(join(vendored, "skills-lock.json"), lockText);
      gitInScratchRepository(vendored, ["init", "-q"]);
      gitInScratchRepository(vendored, ["config", "core.autocrlf", "true"]);
      writeFileSync(join(vendored, ".git/info/exclude"), "*.tmp\n");
      gitInScratchRepository(vendored, ["add", "."]);
      gitInScratchRepository(vendored, ["commit", "-q", "-m", "Initial"]);

      const untracked = join(vendored, ".agents/skills/kept/notes.md");
      writeFileSync(untracked, "Keep me.");
      expect(() => vendorSkill(vendored, "kept", upstream)).toThrow(VendorRefusal);
      expect(readFileSync(untracked, "utf8")).toBe("Keep me.");
      expect(readFileSync(join(vendored, "skills-lock.json"), "utf8")).toBe(lockText);
      rmSync(untracked);

      const ignored = join(vendored, ".agents/skills/kept/local.tmp");
      writeFileSync(ignored, "Ignored but local.");
      expect(() => vendorSkill(vendored, "kept", upstream)).toThrow(VendorRefusal);
      expect(readFileSync(ignored, "utf8")).toBe("Ignored but local.");
      rmSync(ignored);

      const tracked = join(vendored, ".agents/skills/kept/references/more.md");
      writeFileSync(tracked, "Uncommitted edit.");
      expect(() => vendorSkill(vendored, "kept", upstream)).toThrow(VendorRefusal);
      expect(readFileSync(tracked, "utf8")).toBe("Uncommitted edit.");

      gitInScratchRepository(vendored, [
        "checkout",
        "--",
        ".agents/skills/kept/references/more.md",
      ]);
      gitInScratchRepository(vendored, [
        "update-index",
        "--assume-unchanged",
        ".agents/skills/kept/references/more.md",
      ]);
      writeFileSync(tracked, "Edit hidden from git status.");
      expect(
        gitInScratchRepository(vendored, [
          "status",
          "--porcelain",
          "--",
          ".agents/skills/kept",
        ]).trim(),
      ).toBe("");
      expect(() => vendorSkill(vendored, "kept", upstream)).toThrow(VendorRefusal);
      expect(readFileSync(tracked, "utf8")).toBe("Edit hidden from git status.");
      expect(
        gitInScratchRepository(vendored, [
          "ls-files",
          "-v",
          "--",
          ".agents/skills/kept/references/more.md",
        ]),
      ).toMatch(/^h /);

      gitInScratchRepository(vendored, [
        "update-index",
        "--no-assume-unchanged",
        ".agents/skills/kept/references/more.md",
      ]);
      gitInScratchRepository(vendored, [
        "checkout",
        "--",
        ".agents/skills/kept/references/more.md",
      ]);
      writeFileSync(tracked, "Committed.\r\n");
      expect(
        gitInScratchRepository(vendored, [
          "status",
          "--porcelain",
          "--",
          ".agents/skills/kept",
        ]).trim(),
      ).toBe("");
      vendorSkill(vendored, "kept", upstream);
      expect(readFileSync(tracked, "utf8")).toBe("Upstream.");
    },
  );
});

test("inside a git repository, the vendoring step refuses to replace a skill folder edited while the upstream skill is fetched", async () => {
  await inTemporaryTree(
    {
      "upstream/skills/kept/SKILL.md": skillText,
      "upstream/skills/kept/references/more.md": "Upstream.",
      "vendored/.agents/skills/kept/SKILL.md": skillText,
      "vendored/.agents/skills/kept/references/more.md": "Committed.",
    },
    (root) => {
      const upstream = join(root, "upstream");
      gitInScratchRepository(upstream, ["init", "-q"]);
      gitInScratchRepository(upstream, ["add", "."]);
      gitInScratchRepository(upstream, ["commit", "-q", "-m", "Release"]);
      const pinned = gitInScratchRepository(upstream, ["rev-parse", "HEAD"]).trim();
      const vendored = join(root, "vendored");
      writeFileSync(
        join(vendored, "skills-lock.json"),
        JSON.stringify({
          skills: {
            kept: {
              source: "someone/skills",
              commit: pinned,
              skillPath: "skills/kept/SKILL.md",
              computedHash: "0",
            },
          },
        }),
      );
      gitInScratchRepository(vendored, ["init", "-q"]);
      gitInScratchRepository(vendored, ["add", "."]);
      gitInScratchRepository(vendored, ["commit", "-q", "-m", "Initial"]);

      const shimDirectory = join(root, "git-shim");
      mkdirSync(shimDirectory);
      const shim = join(shimDirectory, "git");
      const countFile = join(root, "hash-object-count");
      const marker = join(root, "hash-object-delayed");
      writeFileSync(
        shim,
        `#!/bin/sh\nfor argument in "$@"; do\n  if [ "$argument" = .agents/skills/kept/references/more.md ]; then\n    echo x >> ${JSON.stringify(countFile)}\n    if [ "$(wc -l < ${JSON.stringify(countFile)})" -ge 2 ]; then\n      touch ${JSON.stringify(marker)}\n      sleep 1\n    fi\n  fi\ndone\nexec /usr/bin/git "$@"\n`,
      );
      chmodSync(shim, 0o755);
      const tracked = join(vendored, ".agents/skills/kept/references/more.md");
      const writer = join(root, "writer.sh");
      writeFileSync(
        writer,
        `#!/bin/sh\nwhile [ ! -e ${JSON.stringify(marker)} ]; do sleep 0.05; done\nprintf %s "Written while fetching." > ${JSON.stringify(tracked)}\n`,
      );
      chmodSync(writer, 0o755);
      const child = spawn(writer, [], { stdio: "ignore" });
      const path = process.env.PATH;
      process.env.PATH = `${shimDirectory}:${path}`;
      try {
        expect(() => vendorSkill(vendored, "kept", upstream)).toThrow(
          "its files changed while it was being replaced",
        );
      } finally {
        process.env.PATH = path;
        child.kill();
      }
      expect(readFileSync(tracked, "utf8")).toBe("Written while fetching.");
      expect(existsSync(join(vendored, ".agents/skills/kept.vendored-backup"))).toBe(false);
    },
  );
});

function trackedFiles(directory: string): string[] {
  return pathsIn(git(["-C", repositoryRoot, "ls-files", "-z", "--", directory]));
}

function isIgnored(path: string): boolean {
  return gitRun(["-C", repositoryRoot, "check-ignore", "-q", path]).status === 0;
}

test(`in ${skillFolders}, git ignores the approved package skills and tracks every other entry`, () => {
  const approved = approvedSkills();
  const violations = skillDirectories.flatMap((directory) => {
    const tracked = trackedFiles(directory);
    const isTracked = (entry: string) =>
      tracked.some(
        (file) => file === `${directory}/${entry}` || file.startsWith(`${directory}/${entry}/`),
      );
    const entries = existsSync(join(repositoryRoot, directory))
      ? readdirSync(join(repositoryRoot, directory))
      : [];
    return [
      ...approved
        .filter(({ name }) => isTracked(name))
        .map(
          ({ pack, name }) =>
            `${directory}/${name}: a project skill has the name of the skill ${pack} ships and ${workspaceFile} approves. Rename one of them.`,
        ),
      ...approved
        .filter(({ name }) => !isTracked(name) && !isIgnored(`${directory}/${name}`))
        .map(
          ({ name }) =>
            `${directory}/${name}: let pnpm's ${packageSkillIgnoreFile} there ignore it; run vp install and commit that file.`,
        ),
      ...outsideSkills()
        .filter(({ source }) => source !== "package")
        .filter(({ name }) => !isTracked(name))
        .map(
          ({ name, source }) =>
            `${directory}/${name}: it is a ${source} skill of outsideSkills in scripts/package-skills.ts, so commit it there.`,
        ),
      ...entries
        .filter((entry) => !approved.some(({ name }) => name === entry))
        .filter((entry) => !isTracked(entry))
        .map(
          (entry) =>
            `${directory}/${entry}: it is neither tracked nor a package skill ${workspaceFile} approves. Commit it, approve it there, or remove it.`,
        ),
    ];
  });

  expect(violations).toEqual([]);
});

test.skipIf(!installed)(
  `pnpm links exactly the approved package skills into ${skillFolders}, each to its package, holding the files whose hash ${reviewedSkillsFile} records`,
  () => {
    expect(linkProblems(repositoryRoot, approvedSkills(), reviewedHashes())).toEqual([]);
  },
);

test.skipIf(!installed)(
  `plain Node runs ${packageSkillCheck}, with no build and no test runner`,
  () => {
    const check = spawnSync(process.execPath, [packageSkillCheck], {
      cwd: repositoryRoot,
      encoding: "utf8",
      timeout: plainNodeTimeout,
    });

    expect(check.stderr).toBe("");
    expect(check.status).toBe(0);
  },
);

test(`the Solid 2 canary checks the package skills in a step of its own with plain Node, and no workflow picks tests by title`, () => {
  const lines = workflowFiles.flatMap((file) =>
    readFileSync(join(repositoryRoot, file), "utf8")
      .split("\n")
      .map((line, index) => ({ line, at: `${file}:${index + 1}` })),
  );
  const pickedByTitle = lines
    .filter(({ line }) => testsPickedByTitle.test(line))
    .map(
      ({ at }) =>
        `${at}: a title filter that matches no test passes. Run a test file by its path, or a script.`,
    );

  expect(lines.map(({ line }) => line)).toContain(`        run: node ${packageSkillCheck}`);
  expect(pickedByTitle).toEqual([]);
});

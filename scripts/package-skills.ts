import { createHash } from "node:crypto";
import {
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { git, gitRun, pathsIn } from "#/scripts/git.ts";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import { workspaceFile } from "#/scripts/workspace-file.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

export const reviewedSkillsFile = "scripts/reviewed-skills.json";
const skillsLockFile = "skills-lock.json";
export const kitSkills: readonly string[] = ["solid-2"];
export const skillDirectories = [".agents/skills", ".claude/skills"];
const skillFile = "SKILL.md";

export type PackageSkill = { pack: string; name: string };
type ReviewedHashes = Record<string, Record<string, string>>;

export function approvedSkills(): PackageSkill[] {
  return Object.entries(pnpmSettings().approvedSkills).flatMap(([pack, names]) =>
    names.map((name) => ({ pack, name })),
  );
}

type OutsideSkill = { name: string; source: "package" | "vendored" | "kit" };

type PinnedSkill = { source: string; commit: string; skillPath: string; computedHash: string };
type LockedSkill = { pinned: PinnedSkill } | { unpinned: string };
const fullCommit = /^[0-9a-f]{40}$/;

export class VendorRefusal extends Error {}
export const vendorScript = "scripts/vendor-skill.ts";

type ShippingPackage = { pack: string; folder: string };
const lockedSourcePackages: Readonly<Record<string, ShippingPackage>> = {
  "e2e-inc/e2e": { pack: "e2e", folder: "node_modules/e2e" },
  "vercel-labs/ui": { pack: "@ui-sdk/core", folder: "packages/core/node_modules/@ui-sdk/core" },
};
const lockExcludedFiles = ["metadata.json"];
const lockExcludedFolders = [".git", "__pycache__", "__pypackages__"];

type SkillsLock = { skills: Record<string, Record<string, unknown>> };

function readLock(root: string): SkillsLock {
  return JSON.parse(readFileSync(join(root, skillsLockFile), "utf8"));
}

function lockedSkillOf(name: string, entry: Record<string, unknown>): LockedSkill {
  const { source, commit, ref, skillPath, computedHash } = entry;
  if (
    typeof source !== "string" ||
    typeof skillPath !== "string" ||
    typeof computedHash !== "string"
  ) {
    return { unpinned: `${skillsLockFile} gives ${name} no source, skillPath or computedHash.` };
  }
  if (typeof commit !== "string" || !fullCommit.test(commit)) {
    return {
      unpinned: `${skillsLockFile} records no full commit for ${name}, so no release says which files it holds. Find the commit of ${source} whose ${dirname(skillPath)} hashes to ${computedHash} and record it as commit.`,
    };
  }
  if (ref !== undefined && ref !== commit) {
    return {
      unpinned: `${skillsLockFile} gives ${name} the ref ${JSON.stringify(ref)} beside the commit ${commit}. Make the ref the commit, or drop it.`,
    };
  }
  return { pinned: { source, commit, skillPath, computedHash } };
}

function lockedSkills(root: string): Record<string, LockedSkill> {
  return Object.fromEntries(
    Object.entries(readLock(root).skills).map(([name, entry]) => [
      name,
      lockedSkillOf(name, entry),
    ]),
  );
}

export function outsideSkills(): OutsideSkill[] {
  return [
    ...approvedSkills().map(({ name }) => ({ name, source: "package" as const })),
    ...Object.keys(lockedSkills(repositoryRoot)).map((name) => ({
      name,
      source: "vendored" as const,
    })),
    ...kitSkills.map((name) => ({ name, source: "kit" as const })),
  ];
}

function lockedPath(path: string): boolean {
  const parts = path.split("/");
  return (
    !lockExcludedFiles.includes(parts.at(-1) ?? "") &&
    !parts.slice(0, -1).some((part) => lockExcludedFolders.includes(part))
  );
}

function skillFilesOf(root: string, folder: string): string[] {
  const absolute = join(root, folder);
  const listed = gitRun([
    "-C",
    root,
    "ls-files",
    "-z",
    "--cached",
    "--others",
    "--exclude-standard",
    "--",
    folder,
  ]);
  if (listed.status !== 0) return lockFilesOf(absolute);
  return pathsIn(listed.stdout)
    .map((path) => path.slice(folder.length + 1))
    .filter((path) => lockedPath(path) && existsSync(join(absolute, path)));
}

function lockFilesOf(folder: string, prefix = ""): string[] {
  return readdirSync(join(folder, prefix), { withFileTypes: true }).flatMap((entry) => {
    const path = `${prefix}${entry.name}`;
    if (lockExcludedFiles.includes(entry.name)) return [];
    if (entry.isDirectory()) {
      return lockExcludedFolders.includes(entry.name) ? [] : lockFilesOf(folder, `${path}/`);
    }
    return entry.isFile() ? [path] : [];
  });
}

function withUnixLineEnds(content: Buffer): Buffer {
  if (content.includes(0) || !content.includes("\r\n")) return content;
  return Buffer.from(content.toString("latin1").replaceAll("\r\n", "\n"), "latin1");
}

export function lockHashOf(folder: string, files: readonly string[] = lockFilesOf(folder)): string {
  const entries = files
    .map((path) => ({
      path: Buffer.from(path),
      content: withUnixLineEnds(readFileSync(join(folder, path))),
    }))
    .sort((left, right) => Buffer.compare(left.path, right.path));
  const hash = createHash("sha256");
  for (const { path, content } of entries) {
    for (const part of [
      path,
      Buffer.from("\0"),
      Buffer.from(String(content.length)),
      Buffer.from("\0"),
      content,
    ]) {
      hash.update(part);
    }
  }
  return hash.digest("hex");
}

function shippedCopyProblems(
  root: string,
  name: string,
  hash: string,
  source: string,
  revendor: string,
): string[] {
  const shipping = lockedSourcePackages[source];
  if (shipping === undefined) return [];
  const shipped = join(root, shipping.folder, "skills", name);
  if (!existsSync(shipped) || lockHashOf(shipped) === hash) return [];
  return [
    `${skillDirectories[0]}/${name}: it differs from the copy the installed ${shipping.pack} package ships, so it documents another release. Record the upstream commit of the pinned release in ${skillsLockFile}, then: ${revendor}`,
  ];
}

export function vendoredSkillProblems(root: string): string[] {
  const [agentsDirectory, linksDirectory] = skillDirectories;
  return Object.entries(lockedSkills(root)).flatMap(([name, locked]) => {
    if ("unpinned" in locked) return [locked.unpinned];
    const { source, commit, computedHash } = locked.pinned;
    const folder = join(root, agentsDirectory, name);
    const revendor = `Run node ${vendorScript} ${name}, which copies the skill from ${source} at ${commit}, the commit ${skillsLockFile} records, and records its hash.`;
    if (!existsSync(join(folder, skillFile))) {
      return [
        `${agentsDirectory}/${name}: ${skillsLockFile} vendors this skill, but its ${skillFile} is missing. ${revendor}`,
      ];
    }
    const link = join(root, linksDirectory, name);
    const linked =
      existsSync(link) &&
      lstatSync(link).isSymbolicLink() &&
      readlinkSync(link) === `../../${agentsDirectory}/${name}`;
    const hash = lockHashOf(folder, skillFilesOf(root, `${agentsDirectory}/${name}`));
    return [
      ...(linked
        ? []
        : [
            `${linksDirectory}/${name}: make it a symbolic link to ../../${agentsDirectory}/${name}.`,
          ]),
      ...(hash === computedHash
        ? []
        : [
            `${agentsDirectory}/${name}: its files hash to ${hash}, not the ${computedHash} ${skillsLockFile} records, so it changed since it was vendored. ${revendor}`,
          ]),
      ...shippedCopyProblems(root, name, hash, source, revendor),
    ];
  });
}

function trackedContentProblems(root: string, folder: string): string[] {
  const listed = gitRun(["-C", root, "ls-files", "-s", "-z", "--", folder]);
  if (listed.status !== 0) {
    return [
      `${folder}: git ls-files failed, so the existing files cannot be compared with the index.`,
    ];
  }
  return pathsIn(listed.stdout).flatMap((record) => {
    const tab = record.indexOf("\t");
    const metadata = record.slice(0, tab).split(" ");
    const object = metadata[1] ?? "";
    const stage = metadata[2] ?? "";
    const path = record.slice(tab + 1);
    if (stage !== "0") {
      return [
        `${path}: its index entry is unmerged, so replacing ${folder} could discard an edit.`,
      ];
    }
    const absolute = join(root, path);
    const entry = lstatSync(absolute, { throwIfNoEntry: false });
    if (entry?.isFile() !== true) {
      return [
        `${path}: it is missing or is not a file in the working tree, so replacing ${folder} could discard an edit git does not report.`,
      ];
    }
    const hashed = gitRun(["-C", root, "hash-object", "--path", path, "--stdin"], {
      input: readFileSync(absolute),
    });
    if (hashed.status !== 0) {
      return [
        `${path}: git hash-object failed, so replacing ${folder} could discard an edit git does not report.`,
      ];
    }
    return hashed.stdout.trim() === object
      ? []
      : [
          `${path}: its contents differ from the index although git status may not report them, so replacing ${folder} could discard them.`,
        ];
  });
}

function ensureCleanTarget(root: string, folder: string, name: string): void {
  if (lstatSync(join(root, folder), { throwIfNoEntry: false }) === undefined) return;
  const inside = gitRun(["-C", root, "rev-parse", "--is-inside-work-tree"]);
  if (inside.status !== 0 || inside.stdout.trim() !== "true") return;
  const status = gitRun([
    "-C",
    root,
    "status",
    "--porcelain",
    "--untracked-files=all",
    "--ignored",
    "--",
    folder,
  ]);
  if (status.status !== 0) {
    throw new VendorRefusal(
      `${folder}: git status failed, so the existing files cannot be checked before replacing them.`,
    );
  }
  if (status.stdout.trim() !== "") {
    throw new VendorRefusal(
      `${folder}: it holds uncommitted, untracked or ignored files. Move, commit or discard them, then run node ${vendorScript} ${name}.`,
    );
  }
  const incomparable = trackedContentProblems(root, folder);
  if (incomparable.length > 0) {
    throw new VendorRefusal(
      `${folder}: git cannot prove every tracked file is unchanged: ${incomparable.join(" ")} Move, commit or discard those changes, then run node ${vendorScript} ${name}.`,
    );
  }
}

function restoreBackup(backup: string, target: string): void {
  if (existsSync(backup) && !existsSync(target)) renameSync(backup, target);
}

function replaceVendoredSkill(
  root: string,
  relativeTarget: string,
  name: string,
  incoming: string,
  firstSnapshot: string,
): void {
  const target = join(root, relativeTarget);
  const backup = `${target}.vendored-backup`;
  if (lstatSync(backup, { throwIfNoEntry: false }) !== undefined) {
    throw new VendorRefusal(
      `${relativeTarget}: ${backup.slice(root.length + 1)} already exists. Inspect it, move it away, then run node ${vendorScript} ${name}.`,
    );
  }
  const targetExists = lstatSync(target, { throwIfNoEntry: false }) !== undefined;
  if (targetExists) {
    renameSync(target, backup);
    if (lockHashOf(backup, lockFilesOf(backup)) !== firstSnapshot) {
      renameSync(backup, target);
      throw new VendorRefusal(
        `${relativeTarget}: its files changed while it was being replaced, so the replacement was stopped before any edit was discarded.`,
      );
    }
  }
  try {
    renameSync(incoming, target);
  } catch (error) {
    if (targetExists) restoreBackup(backup, target);
    throw error;
  }
  if (targetExists) rmSync(backup, { recursive: true, force: true });
}

export function vendorSkill(root: string, name: string, repository?: string): string {
  const [agentsDirectory, linksDirectory] = skillDirectories;
  const lock = readLock(root);
  const entry = lock.skills[name];
  if (entry === undefined)
    throw new VendorRefusal(`${skillsLockFile} vendors no skill named ${name}.`);
  const locked = lockedSkillOf(name, entry);
  if ("unpinned" in locked) throw new VendorRefusal(locked.unpinned);
  const { source, commit, skillPath } = locked.pinned;
  const folder = dirname(skillPath);
  const relativeTarget = `${agentsDirectory}/${name}`;
  ensureCleanTarget(root, relativeTarget, name);
  const target = join(root, relativeTarget);
  const targetExists = lstatSync(target, { throwIfNoEntry: false }) !== undefined;
  const firstSnapshot = targetExists ? lockHashOf(target, lockFilesOf(target)) : "";
  const scratch = mkdtempSync(join(tmpdir(), "vendor-skill-"));
  const incoming = `${target}.vendoring`;
  try {
    git([
      "clone",
      "--quiet",
      "--no-checkout",
      "--filter=blob:none",
      repository ?? `https://github.com/${source}.git`,
      scratch,
    ]);
    git(["-C", scratch, "checkout", "--quiet", commit, "--", folder]);
    rmSync(incoming, { recursive: true, force: true });
    cpSync(join(scratch, folder), incoming, { recursive: true });
    ensureCleanTarget(root, relativeTarget, name);
    replaceVendoredSkill(root, relativeTarget, name, incoming, firstSnapshot);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
    rmSync(incoming, { recursive: true, force: true });
  }
  const link = join(root, linksDirectory, name);
  if (!existsSync(link)) {
    mkdirSync(join(root, linksDirectory), { recursive: true });
    symlinkSync(`../../${agentsDirectory}/${name}`, link);
  }
  const computedHash = lockHashOf(target, skillFilesOf(root, `${agentsDirectory}/${name}`));
  lock.skills[name] = {
    ...entry,
    ...(entry.ref === undefined ? {} : { ref: commit }),
    computedHash,
  };
  writeFileSync(join(root, skillsLockFile), `${JSON.stringify(lock, null, 2)}\n`);
  return computedHash;
}

export function reviewedHashes(): ReviewedHashes {
  return JSON.parse(readFileSync(join(repositoryRoot, reviewedSkillsFile), "utf8"));
}

export function frontMatterOf(text: string): Record<string, string> {
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  return Object.fromEntries(
    block
      .split("\n")
      .map((line) => /^([a-z-]+): (.*)$/.exec(line))
      .filter((match): match is RegExpExecArray => match !== null)
      .map(([, key, value]) => [key, value]),
  );
}

function byCodeUnit(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function skillFolderEntries(folder: string): { files: string[]; neitherFileNorFolder: string[] } {
  const files: string[] = [];
  const neitherFileNorFolder: string[] = [];
  const walk = (directory: string): void => {
    for (const name of readdirSync(join(folder, directory))) {
      const path = directory === "" ? name : `${directory}/${name}`;
      const entry = lstatSync(join(folder, path));
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) files.push(path);
      else neitherFileNorFolder.push(path);
    }
  };
  walk("");
  return {
    files: files.sort(byCodeUnit),
    neitherFileNorFolder: neitherFileNorFolder.sort(byCodeUnit),
  };
}

function lengthPrefixed(bytes: Buffer): Buffer[] {
  return [Buffer.from(`${bytes.length}:`), bytes];
}

function hashOfFiles(folder: string, files: readonly string[]): string {
  const hash = createHash("sha256");
  for (const path of files) {
    for (const part of [Buffer.from(path), readFileSync(join(folder, path))]) {
      for (const chunk of lengthPrefixed(part)) hash.update(chunk);
    }
  }
  return hash.digest("hex");
}

export function folderHash(folder: string): string {
  const { files, neitherFileNorFolder } = skillFolderEntries(folder);
  return [hashOfFiles(folder, files), ...neitherFileNorFolder].join(" ");
}

export function reviewProblems(
  approved: readonly PackageSkill[],
  reviewed: ReviewedHashes,
): string[] {
  const recorded = Object.entries(reviewed).flatMap(([pack, skills]) =>
    Object.keys(skills).map((name) => ({ pack, name })),
  );
  const isIn = (list: readonly PackageSkill[], { pack, name }: PackageSkill) =>
    list.some((entry) => entry.pack === pack && entry.name === name);
  return [
    ...approved
      .filter((skill) => !isIn(recorded, skill))
      .map(
        ({ pack, name }) =>
          `${reviewedSkillsFile}: record the reviewed hash of ${pack} ${name}, which ${workspaceFile} approves.`,
      ),
    ...recorded
      .filter((skill) => !isIn(approved, skill))
      .map(
        ({ pack, name }) =>
          `${reviewedSkillsFile}: remove ${pack} ${name}, which ${workspaceFile} does not approve.`,
      ),
  ];
}

function linkedSkillProblems(
  root: string,
  directory: string,
  { pack, name }: PackageSkill,
  reviewed: string | undefined,
): string[] {
  const link = join(root, directory, name);
  const target = existsSync(link) && lstatSync(link).isSymbolicLink() ? readlinkSync(link) : "";
  if (!target.includes(`/node_modules/${pack}/skills/${name}`)) {
    return [
      `${directory}/${name}: pnpm has not linked ${pack}'s skill ${name} here. Run vp install.`,
    ];
  }
  const folder = realpathSync(link);
  const { files, neitherFileNorFolder } = skillFolderEntries(folder);
  if (neitherFileNorFolder.length > 0) {
    return neitherFileNorFolder.map(
      (path) =>
        `${directory}/${name}/${path}: ${pack} ships a symbolic link here, or something else that is neither a file nor a folder, which the reviewed hash does not follow. Do not approve the skill until it ships files only.`,
    );
  }
  if (!files.includes(skillFile)) {
    return [`${directory}/${name}: ${pack} ships this skill without a ${skillFile}.`];
  }
  const front = frontMatterOf(readFileSync(join(folder, skillFile), "utf8"));
  const hash = hashOfFiles(folder, files);
  return [
    ...(front.name === name
      ? []
      : [`${directory}/${name}/${skillFile}: ${pack} names this skill "${front.name}".`]),
    ...(hash === reviewed
      ? []
      : [
          `${directory}/${name}: ${pack} ${reviewed === undefined ? "ships this skill with no reviewed hash" : "changed the files of this skill"}. Read every file of it, hidden ones included, as data, then record its hash, ${hash}, in ${reviewedSkillsFile}.`,
        ]),
  ];
}

export function linkProblems(
  root: string,
  approved: readonly PackageSkill[],
  reviewed: ReviewedHashes,
): string[] {
  return skillDirectories.flatMap((directory) => {
    const linkedToPackages = readdirSync(join(root, directory)).filter((entry) => {
      const path = join(root, directory, entry);
      return lstatSync(path).isSymbolicLink() && readlinkSync(path).includes("node_modules/");
    });
    return [
      ...linkedToPackages
        .filter((entry) => !approved.some(({ name }) => name === entry))
        .map(
          (entry) =>
            `${directory}/${entry}: it links a package skill that ${workspaceFile} does not approve. Remove the link, or read the skill and approve it there by name.`,
        ),
      ...approved.flatMap((skill) =>
        linkedSkillProblems(root, directory, skill, reviewed[skill.pack]?.[skill.name]),
      ),
    ];
  });
}

export function packageSkillProblems(): string[] {
  const approved = approvedSkills();
  const reviewed = reviewedHashes();
  return [
    ...reviewProblems(approved, reviewed),
    ...linkProblems(repositoryRoot, approved, reviewed),
  ];
}

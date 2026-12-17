import { gateName } from "#/scripts/gate.ts";

export const automergeLabel = "automerge";

export const protectedPaths: readonly string[] = [
  ".github/",
  "scripts/gate.ts",
  "scripts/check-gate.ts",
  "scripts/automerge.ts",
  "scripts/enable-automerge.ts",
];

export type PullReading = {
  state: string;
  draft: boolean;
  baseRef: string;
  baseRepository: string;
  headRepository: string | undefined;
};

export type AutomergeInput = {
  pull: PullReading;
  defaultBranch: string;
  requiredContexts: readonly string[];
  files: readonly string[];
};

export function requiredContextsOf(rules: unknown): string[] {
  if (!Array.isArray(rules)) return [];
  return rules.flatMap((rule: unknown) => {
    if (typeof rule !== "object" || rule === null) return [];
    if (Reflect.get(rule, "type") !== "required_status_checks") return [];
    const parameters: unknown = Reflect.get(rule, "parameters");
    const checks: unknown =
      typeof parameters === "object" && parameters !== null
        ? Reflect.get(parameters, "required_status_checks")
        : undefined;
    return Array.isArray(checks)
      ? checks.flatMap((check: unknown) => {
          const context: unknown =
            typeof check === "object" && check !== null ? Reflect.get(check, "context") : undefined;
          return typeof context === "string" ? [context] : [];
        })
      : [];
  });
}

export function protectedFilesOf(files: readonly string[]): string[] {
  return files.filter((file) =>
    protectedPaths.some((path) => (path.endsWith("/") ? file.startsWith(path) : file === path)),
  );
}

export function automergeRefusals({
  pull,
  defaultBranch,
  requiredContexts,
  files,
}: AutomergeInput): string[] {
  const protectedFiles = protectedFilesOf(files);
  return [
    ...(pull.state === "open" ? [] : [`The pull request is ${pull.state}, not open.`]),
    ...(pull.draft ? ["The pull request is a draft."] : []),
    ...(pull.baseRef === defaultBranch
      ? []
      : [
          `Its base is ${pull.baseRef}, not ${defaultBranch}, so a merge would land on a branch the ruleset does not guard.`,
        ]),
    ...(pull.headRepository === pull.baseRepository
      ? []
      : ["Its head is in another repository. Auto-merge is for branches of this repository."]),
    ...(requiredContexts.includes(gateName)
      ? []
      : [
          `The ruleset of ${defaultBranch} does not require the ${gateName} check, so auto-merge would merge on fewer checks than the gate holds. The owner adds ${gateName} to the ruleset first.`,
        ]),
    ...(protectedFiles.length === 0
      ? []
      : [
          `It changes ${protectedFiles.join(", ")}, which hold the gate and this workflow. A pull request can edit the checks it faces, so the owner merges it by hand.`,
        ]),
  ];
}

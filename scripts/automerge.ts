import { field } from "#/scripts/github-api.ts";
import { gateName, rulesetChecks } from "#/scripts/gate.ts";

export const automergeLabel = "automerge";

export const protectedPaths: readonly string[] = [
  ".github/",
  "scripts/gate.ts",
  "scripts/check-gate.ts",
  "scripts/github-api.ts",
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

export type RequiredChecks = { contexts: readonly string[]; upToDate: boolean };

export type AutomergeInput = {
  pull: PullReading;
  defaultBranch: string;
  requiredChecks: RequiredChecks;
  files: readonly string[];
};

export function requiredChecksOf(rules: unknown): RequiredChecks {
  const parameters = Array.isArray(rules)
    ? rules
        .filter((rule: unknown) => field(rule, "type") === "required_status_checks")
        .map((rule: unknown) => field(rule, "parameters"))
    : [];
  return {
    contexts: parameters.flatMap((each: unknown) => {
      const checks = field(each, "required_status_checks");
      return Array.isArray(checks)
        ? checks.flatMap((check: unknown) => {
            const context = field(check, "context");
            return typeof context === "string" ? [context] : [];
          })
        : [];
    }),
    upToDate: parameters.some(
      (each: unknown) => field(each, "strict_required_status_checks_policy") === true,
    ),
  };
}

export function protectedFilesOf(files: readonly string[]): string[] {
  return files.filter((file) =>
    protectedPaths.some((path) => (path.endsWith("/") ? file.startsWith(path) : file === path)),
  );
}

export function automergeRefusals({
  pull,
  defaultBranch,
  requiredChecks,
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
    ...[gateName, ...rulesetChecks]
      .filter((name) => !requiredChecks.contexts.includes(name))
      .map(
        (name) =>
          `The ruleset of ${defaultBranch} does not require the ${name} check, so auto-merge could merge with that check red or missing. The owner adds ${name} to the ruleset first.`,
      ),
    ...(requiredChecks.upToDate
      ? []
      : [
          `The ruleset of ${defaultBranch} does not require a branch to be up to date before it merges, so auto-merge could merge a head whose checks ran against an older ${defaultBranch}, as the rows over the cell limit that #299 fixed did. The owner turns on "Require branches to be up to date before merging" in the ruleset first.`,
        ]),
    ...(protectedFiles.length === 0
      ? []
      : [
          `It changes ${protectedFiles.join(", ")}, which hold the gate and this workflow. A pull request that changes them can fail its own gate, which runs the base's scripts, and a push to it can race the recheck, so the owner merges it by hand.`,
        ]),
  ];
}

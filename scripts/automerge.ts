import { type RequiredCheck, parseRequiredChecks } from "#/scripts/github-api.ts";
import { gateName, rulesetChecks } from "#/scripts/gate.ts";

export const automergeLabel = "automerge";

export const githubActionsApp = 15368;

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

export type AutomergeInput = {
  pull: PullReading;
  defaultBranch: string;
  requiredChecks: readonly RequiredCheck[];
  files: readonly string[];
};

export function requiredChecksOf(rules: unknown): RequiredCheck[] {
  try {
    return parseRequiredChecks(rules);
  } catch {
    return [];
  }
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
    ...[gateName, ...rulesetChecks].flatMap((name) => {
      const required = requiredChecks.filter(({ context }) => context === name);
      if (required.length === 0) {
        return [
          `The ruleset of ${defaultBranch} does not require the ${name} check, so auto-merge could merge with that check red or missing. The owner adds ${name} to the ruleset first.`,
        ];
      }
      return required
        .filter(({ integrationId }) => integrationId !== githubActionsApp)
        .map(
          ({ integrationId }) =>
            `The ruleset of ${defaultBranch} requires the ${name} check from ${integrationId === undefined ? "any app" : `app ${integrationId}`}, not from GitHub Actions (${githubActionsApp}), so another app could pass it. The owner sets its source to GitHub Actions first.`,
        );
    }),
    ...(protectedFiles.length === 0
      ? []
      : [
          `It changes ${protectedFiles.join(", ")}, which hold the gate and this workflow. A pull request that changes them can fail its own gate, which runs the base's scripts, and a push to it can race the recheck, so the owner merges it by hand.`,
        ]),
  ];
}

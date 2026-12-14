import { describe, expect, test } from "vite-plus/test";
import { hookOn, howTheHookRuns } from "#/tests/support/bash-hook.ts";

const hook = "scripts/refuse-forbidden-commands.mjs";
const refusals = {
  noVerify:
    "--no-verify skips the commit-msg and pre-push checks, and CI does not run the commit-message check again. Fix what the hook reports and run the command without it.",
  forcePush:
    "a forced push rewrites a branch other agents and the pull request already hold. Merge the base into your branch with git merge -m and push the merge.",
  rebase:
    "main takes merge commits only, and a rebase rewrites commits that may be pushed. Merge the base into your branch with git merge -m.",
  playwrightInstall:
    "the browsers are provided, and playwright install downloads ones the pinned Playwright cannot find. Use the provided browsers, and run playwright install-deps once per container if their libraries are missing.",
  pullRequestDecision:
    "the owner merges and approves pull requests. Leave it open and say whether it can merge now and what blocks it.",
};
const refused: [keyof typeof refusals, string][] = [
  ["noVerify", "git commit --no-verify -m wip"],
  ["noVerify", "git commit -nm wip"],
  ["noVerify", "git commit -n -m wip"],
  ["noVerify", "git push --no-verify"],
  ["noVerify", "git -C ../other merge --no-verify main"],
  ["noVerify", "git add -A && git commit --no-verify -m wip"],
  ["forcePush", "git push --force"],
  ["forcePush", "git push -f origin main"],
  ["forcePush", "git push --force-with-lease origin branch"],
  ["forcePush", "git push --force-with-lease=branch:abc123"],
  ["forcePush", "git push --force-if-includes origin branch"],
  ["forcePush", "git push -fu origin branch"],
  ["forcePush", "git push origin +branch"],
  ["forcePush", "git push origin +HEAD:refs/heads/branch"],
  ["forcePush", "git -c push.default=current push -f"],
  ["forcePush", "echo $(git push --force)"],
  ["rebase", "git rebase main"],
  ["rebase", "git rebase -i HEAD~3"],
  ["rebase", "git -C ../other rebase --continue"],
  ["rebase", "git pull --rebase"],
  ["rebase", "git pull --rebase=merges origin main"],
  ["playwrightInstall", "playwright install"],
  ["playwrightInstall", "npx playwright install chromium"],
  ["playwrightInstall", "npx -y playwright install --with-deps"],
  ["playwrightInstall", "pnpm exec playwright install webkit"],
  ["playwrightInstall", "vp exec playwright install"],
  ["pullRequestDecision", "gh api -X PUT repos/o/r/pulls/12/merge"],
  ["pullRequestDecision", "gh api --method PUT repos/o/r/pulls/12/merge -f merge_method=merge"],
  ["pullRequestDecision", "gh api -XPUT repos/o/r/pulls/12/ccr/auto_merge -f merge_method=squash"],
  ["pullRequestDecision", "gh api repos/o/r/pulls/12/merge -f merge_method=merge"],
  ["pullRequestDecision", "gh api repos/o/r/pulls/12/reviews -f event=APPROVE"],
  ["pullRequestDecision", "gh api repos/o/r/pulls/12/reviews -f event=approve -f body=ok"],
];
const allowed = [
  "git status",
  "git push",
  "git push -u origin claude/branch",
  "git push -n origin branch",
  "git push --dry-run",
  "git push origin branch:refs/heads/other",
  "git commit -m wip",
  'git commit -m "never use --no-verify"',
  'git commit -m "git push --force"',
  "git commit --amend --no-edit",
  "git commit -am wip",
  "git commit --signoff -m wip",
  "git merge -m wip main",
  "git merge --no-edit main",
  "git pull",
  "git pull --no-rebase",
  "git log --grep rebase",
  "git help rebase",
  'grep -n "git rebase" AGENTS.md',
  "echo git rebase main",
  "git config pull.rebase false",
  "playwright install-deps webkit firefox",
  "npx playwright install-deps",
  "pnpm exec playwright test",
  "npx playwright --version",
  'echo "run playwright install"',
  "gh api repos/o/r/pulls/12/merge",
  "gh api -X GET repos/o/r/pulls/12/merge",
  "gh api repos/o/r/pulls/12/reviews",
  "gh api repos/o/r/pulls/12/reviews -f event=COMMENT -f body=ok",
  "gh api repos/o/r/commits/abc/check-runs",
  "gh api repos/o/r/pulls/12 -X PATCH -f title=x",
  "# git push --force\ngit status",
];

describe(`${hook}, ${howTheHookRuns}`, () => {
  test.each(refused)(
    "the forbidden commands hook refuses %s for %j and says what to do instead",
    { tags: ["rule:agent-runs-no-forbidden-command"] },
    (kind, command) => {
      expect(hookOn(hook, command)).toEqual({ status: 2, said: `Refused: ${refusals[kind]}\n` });
    },
  );

  test.each(allowed)("the forbidden commands hook lets %j run", (command) => {
    expect(hookOn(hook, command)).toEqual({ status: 0, said: "" });
  });
});

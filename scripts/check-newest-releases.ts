import { gitRun, pathsIn } from "#/scripts/git.ts";
import { compareWithNewest, outcomeOf, pinsOf, pullRequestOf } from "#/scripts/newest-releases.ts";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import {
  heldBackEntries,
  releasePolicy,
  releaseSources,
  untilStableMembers,
} from "#/scripts/release-sources.ts";
import { rootManifest } from "#/scripts/repository.ts";

const settings = pnpmSettings();
const pins = pinsOf(rootManifest(), settings.catalog);
const report = compareWithNewest({
  pins,
  ...(await releaseSources(
    pins.flatMap((pin) => (pin.source === "registry" ? [pin.registryName] : [])),
  )),
  policy: releasePolicy(settings),
  now: Date.now(),
  heldBack: heldBackEntries(),
  untilStablePackages: untilStableMembers(settings.catalog),
});

function filesOfThePullRequest(base: string): string[] | undefined {
  const run = gitRun([
    "diff",
    "--name-only",
    "--no-renames",
    "-z",
    `refs/remotes/origin/${base}...HEAD`,
  ]);
  if (run.status === 0) return pathsIn(run.stdout);
  console.error(
    `git diff against origin/${base} failed, so the check treats this pull request as changing the pins:\n${run.stderr.trim()}`,
  );
  return undefined;
}

const { stdout, stderr, exitCode } = outcomeOf(
  report,
  pullRequestOf(process.env, filesOfThePullRequest),
);
for (const line of stdout) console.log(line);
if (stderr.length > 0) console.error(stderr.join("\n"));
process.exitCode = exitCode;

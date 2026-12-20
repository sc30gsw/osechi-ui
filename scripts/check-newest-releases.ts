import { git } from "#/scripts/git.ts";
import {
  compareWithNewest,
  outcomeOf,
  pinsChangedBetween,
  pullRequestOf,
} from "#/scripts/newest-releases.ts";
import { pinInputsAt, pinInputsIn, releaseSources } from "#/scripts/release-sources.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const head = pinInputsIn(repositoryRoot);
const report = compareWithNewest({
  ...head,
  ...(await releaseSources(
    head.pins.flatMap((pin) => (pin.source === "registry" ? [pin.registryName] : [])),
  )),
  now: Date.now(),
});

function pinsChangedByThePullRequest(base: string): ReadonlySet<string> | undefined {
  try {
    const mergeBase = git(["merge-base", `refs/remotes/origin/${base}`, "HEAD"]).trim();
    return pinsChangedBetween(pinInputsAt(mergeBase), head);
  } catch (error) {
    console.error(
      `The pins of origin/${base} could not be read, so the check treats every pin as changed by this pull request:\n${error instanceof Error ? error.message : String(error)}`,
    );
    return undefined;
  }
}

const { stdout, stderr, exitCode } = outcomeOf(
  report,
  pullRequestOf(process.env, pinsChangedByThePullRequest),
);
for (const line of stdout) console.log(line);
if (stderr.length > 0) console.error(stderr.join("\n"));
process.exitCode = exitCode;

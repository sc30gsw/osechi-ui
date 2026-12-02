import { readFileSync } from "node:fs";
import {
  changedFilesIn,
  changeScopeOf,
  compareWithNewest,
  failureLines,
  pinsOf,
  reportTable,
  verdictOf,
  warningLines,
} from "#/scripts/newest-releases.ts";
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
const { comparisons, problems } = compareWithNewest({
  pins,
  ...(await releaseSources(
    pins.flatMap((pin) => (pin.source === "registry" ? [pin.registryName] : [])),
  )),
  policy: releasePolicy(settings),
  now: Date.now(),
  heldBack: heldBackEntries(),
  untilStablePackages: untilStableMembers(settings.catalog),
});

const scope = changeScopeOf(process.env, () =>
  JSON.parse(readFileSync(String(process.env.GITHUB_EVENT_PATH), "utf8")),
);
console.log(reportTable(comparisons));
const { failures, warnings } = verdictOf(problems, scope ? changedFilesIn(scope) : undefined);
if (scope) for (const line of warningLines(warnings, scope.base)) console.log(line);
if (failures.length > 0) {
  console.error(failureLines(failures, scope).join("\n"));
  process.exitCode = 1;
}

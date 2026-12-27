import { spawnSync } from "node:child_process";
import { expect, test } from "vite-plus/test";
import { describeLook, type FunctionStatus, type LookStatus } from "#/packages/core/spec/format.ts";
import { behaviourGapItems } from "#/packages/core/spec/gaps.ts";
import { visualReferenceRelease } from "#/packages/core/spec/look/reference.ts";
import { functionSpecs, lookSpecs } from "#/packages/core/spec/registry.ts";
import type { PrimitiveStatus } from "#/packages/primitives/spec/format.ts";
import { primitiveSpecs } from "#/packages/primitives/spec/registry.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

function statusOf(status: FunctionStatus | LookStatus | PrimitiveStatus): string {
  if (status === "holds") return "holds";
  const fails = typeof status.fails === "string" ? status.fails : JSON.stringify(status.fails);
  return `pending until ${status.until}, fails with ${fails}`;
}

function expectedLedger(): string[] {
  return [
    ["reference", "look", visualReferenceRelease],
    ...functionSpecs.flatMap(([section, spec]) =>
      spec.entries.map((entry) => [
        "function",
        section,
        entry.says,
        statusOf(entry.status),
        entry.id ?? "",
      ]),
    ),
    ...primitiveSpecs.flatMap(([section, spec]) =>
      spec.entries.map((entry) => [
        "function",
        section,
        entry.says,
        statusOf(entry.status),
        entry.id,
      ]),
    ),
    ...lookSpecs.flatMap(([section, spec]) =>
      spec.map((entry) => ["look", section, describeLook(entry), statusOf(entry.status)]),
    ),
    ...Object.entries(behaviourGapItems).map(([item, gap]) => [
      "behaviour",
      item,
      gap.says,
      `specified by ${gap.specifiedBy}`,
    ]),
  ].map((fields) => fields.join("\t"));
}

test(
  "plain Node prints the spec ledger, one line for the release the looks are read from and one for each function entry, look entry and behaviour item the collected registry and gap items hold",
  { tags: ["rule:registry-packages-core-spec", "rule:spec-ledger-plain-node"] },
  () => {
    const run = spawnSync(process.execPath, ["scripts/spec-ledger.ts"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: withoutTestRunnerVariables(),
      maxBuffer: 64 * 1024 * 1024,
      timeout: 60_000,
    });
    const lines = run.stdout.split("\n").filter((line) => line !== "");
    const expected = expectedLedger();

    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(expected.length).toBeGreaterThan(0);
    expect(lines.toSorted()).toEqual(expected.toSorted());
  },
);

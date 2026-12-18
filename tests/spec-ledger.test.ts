import { spawnSync } from "node:child_process";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

test(
  "plain Node prints the spec ledger, loading the collected registry and gap items through Vite's module runner",
  { tags: ["rule:registry-packages-core-spec"] },
  () => {
    const run = spawnSync(process.execPath, ["scripts/spec-ledger.ts"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: withoutTestRunnerVariables(),
      timeout: 60_000,
    });
    const lines = run.stdout.split("\n").filter((line) => line !== "");

    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    expect(lines).toContain(
      "function\tButton\trenders exactly the reference's parts, inner, label, loader, root, section, each with its stable class\tholds",
    );
    expect(lines).toContain(
      "look\tButton\tButton variant=outline, rest, light: color is oklch(0.6204 0.195 253.83)\tpending until Button 22, fails with differs",
    );
    expect(lines).toContain(
      "behaviour\tAccordion 1\ta press opens one item at most unless multiple, and with disableCollapse the open item stays open\tspecified by verify-formal-accordion",
    );
    expect(lines.filter((line) => line.split("\t").length !== 4)).toEqual([]);
  },
);

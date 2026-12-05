import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vite-plus/test";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot, rootManifest } from "#/tests/support/workspace.ts";

const fallow = join(repositoryRoot, "node_modules/.bin/fallow");
const gateScript = "check:fallow";
const gateCommands = [
  "vp exec fallow dead-code --fail-on-issues",
  "vp exec fallow health --fail-on-issues",
];
const failOnIssues = "--fail-on-issues";
const project = {
  "package.json": '{ "name": "scratch", "private": true, "type": "module", "main": "index.ts" }\n',
  "index.ts": 'import { used } from "./used.ts";\n\nconsole.log(used);\n',
  "used.ts": "export const used = 1;\n",
};
const unusedExport = "export const used = 1;\nexport const unused = 2;\n";
const tangledBranches = Array.from(
  { length: 25 },
  (_, index) =>
    `  if (n === ${index}) total += ${index};\n  else if (n > ${index + 100} && n < ${index + 200}) total -= 1;\n`,
).join("");
const tangled = `export function tangle(n: number): number {\n  let total = 0;\n${tangledBranches}  return total;\n}\n`;

function fallowStatus(root: string, command: string): number | null {
  return spawnSync(fallow, [command, failOnIssues], {
    cwd: root,
    encoding: "utf8",
    env: { ...process.env, FALLOW_TELEMETRY_DISABLED: "1" },
  }).status;
}

describe("the whole-repository fallow gate of vp run verify", () => {
  test(
    "vp run verify runs a script that fails on any dead-code or health finding, with no baseline, and not on duplicate code",
    { tags: ["rule:fallow-whole-repo-in-verify"] },
    () => {
      const scripts = rootManifest().scripts ?? {};

      expect(scripts[gateScript]?.split(" && ")).toEqual(gateCommands);
      expect(scripts.verify?.split(" && ")).toContain(`vp run ${gateScript}`);
      expect(scripts[gateScript]).not.toMatch(/baseline|dupes|--report-only/);
    },
  );

  test(
    "fallow dead-code exits 1 on an unused export and 0 once it is gone",
    { tags: ["rule:fallow-whole-repo-in-verify"] },
    async () => {
      await inTemporaryTree({ ...project, "used.ts": unusedExport }, (root) => {
        expect(fallowStatus(root, "dead-code")).toBe(1);
        writeFileSync(join(root, "used.ts"), project["used.ts"]);
        expect(fallowStatus(root, "dead-code")).toBe(0);
      });
    },
  );

  test(
    "fallow health exits 1 on a function over the complexity limits and 0 once it is gone",
    { tags: ["rule:fallow-whole-repo-in-verify"] },
    async () => {
      await inTemporaryTree(
        {
          ...project,
          "index.ts": `import { tangle } from "./tangle.ts";\n\nconsole.log(tangle(1));\n`,
          "tangle.ts": tangled,
        },
        (root) => {
          expect(fallowStatus(root, "health")).toBe(1);
          writeFileSync(join(root, "tangle.ts"), "export const tangle = (n: number) => n;\n");
          expect(fallowStatus(root, "health")).toBe(0);
        },
      );
    },
  );
});

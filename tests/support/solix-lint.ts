import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const fixtureFolder = join(repositoryRoot, "tests/fixtures/solix-lint");
const pluginFile = join(repositoryRoot, "scripts/lint/solix.ts");
const pluginName = "solix";

type Finding = { line: number; message: string };

export function fixtureText(name: string): string {
  return readFileSync(join(fixtureFolder, name), "utf8");
}

export function findingsOf(rule: string, source: string, extension = "tsx"): Promise<Finding[]> {
  const file = `Component.${extension}`;
  const config = {
    jsPlugins: [{ name: pluginName, specifier: pluginFile }],
    categories: { correctness: "off" },
    rules: { [`${pluginName}/${rule}`]: "error" },
  };
  const tree = {
    [file]: source,
    "package.json": JSON.stringify({ name: "solix-lint-fixture", private: true }),
    ".oxlintrc.json": JSON.stringify(config),
  };
  return inTemporaryTree(tree, (root) => {
    const run = spawnSync(installedVp, ["lint", "-c", ".oxlintrc.json", "--format", "json", file], {
      cwd: root,
      encoding: "utf8",
    });
    const report: unknown = JSON.parse(run.stdout || "{}");
    const diagnostics: unknown = Reflect.get(Object(report), "diagnostics");
    if (!Array.isArray(diagnostics)) {
      throw new Error(`vp lint printed no report: ${run.stdout}${run.stderr}`);
    }
    return diagnostics.map((diagnostic): Finding => {
      const [label] = Reflect.get(diagnostic, "labels");
      return {
        line: Reflect.get(Reflect.get(label, "span"), "line"),
        message: Reflect.get(diagnostic, "message"),
      };
    });
  });
}

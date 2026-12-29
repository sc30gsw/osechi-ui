import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { archiveFor, installedArbitre } from "#/scripts/arbitre.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const program = await installedArbitre(
  archiveFor(process.platform, process.arch),
  join(repositoryRoot, "node_modules/.cache/arbitre"),
);
const run = spawnSync(program, ["--no-online", "--shellcheck=", "--pyflakes="], {
  cwd: repositoryRoot,
  stdio: "inherit",
});
if (run.error !== undefined) throw run.error;
process.exitCode = run.status ?? 1;

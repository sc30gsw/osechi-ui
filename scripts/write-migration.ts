import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { migrationFile, migrationMarkdown, readLedger } from "#/scripts/migration.ts";
import { repositoryRoot } from "#/scripts/repository.ts";

const { rows, problems } = readLedger();
if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exitCode = 1;
} else {
  writeFileSync(join(repositoryRoot, migrationFile), migrationMarkdown(rows));
  process.stdout.write(`${migrationFile}: written from ${rows.length} rows.\n`);
}

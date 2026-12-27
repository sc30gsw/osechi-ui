import { execFileSync } from "node:child_process";
import { globSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const checkout = resolve("../..");
const build = `packages/${process.env.OSECHI_MUTATED_PACKAGE}/build.mjs`;

for (const modules of globSync(["node_modules", "{apps,packages}/*/node_modules"], {
  cwd: checkout,
})) {
  symlinkSync(join(checkout, modules), modules);
}

const withDeclarations = "packages/core/build-declarations.whole.mjs";
renameSync("packages/core/build-declarations.mjs", withDeclarations);
writeFileSync(
  "packages/core/build-declarations.mjs",
  'export * from "./build-declarations.whole.mjs";\nexport function buildDeclarations() {}\n',
);
execFileSync(process.execPath, [build], {
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

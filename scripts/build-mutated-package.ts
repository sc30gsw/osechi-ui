import { execFileSync } from "node:child_process";
import { globSync, readFileSync, renameSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { withConstantCallbacks } from "#/scripts/wrapped-callbacks.ts";

const checkout = resolve("../..");
const mutated = `packages/${process.env.OSECHI_MUTATED_PACKAGE}`;

for (const modules of globSync(["node_modules", "{apps,packages}/*/node_modules"], {
  cwd: checkout,
})) {
  symlinkSync(join(checkout, modules), modules);
}

const withDeclarations = "packages/core/build-declarations.whole.ts";
renameSync("packages/core/build-declarations.ts", withDeclarations);
writeFileSync(
  "packages/core/build-declarations.ts",
  'export * from "./build-declarations.whole.ts";\nexport function buildDeclarations() {}\n',
);
for (const file of globSync(`${mutated}/src/**/*.tsx`)) {
  writeFileSync(file, withConstantCallbacks(readFileSync(file, "utf8")));
}
execFileSync(process.execPath, [`${mutated}/build.ts`], {
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

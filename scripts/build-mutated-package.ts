import { execFileSync } from "node:child_process";
import { globSync, symlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const [mutated] = process.argv.slice(2);
const checkout = resolve("../..");

for (const modules of globSync(["node_modules", "{apps,packages}/*/node_modules"], {
  cwd: checkout,
})) {
  symlinkSync(join(checkout, modules), modules);
}
writeFileSync("packages/core/build-declarations.mjs", "export function buildDeclarations() {}\n");
execFileSync(process.execPath, [join(mutated, "build.mjs")], {
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

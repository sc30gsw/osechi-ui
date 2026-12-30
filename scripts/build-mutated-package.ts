import { execFileSync } from "node:child_process";
import {
  existsSync,
  globSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { withConstantCallbacks } from "#/scripts/wrapped-callbacks.ts";

const checkout = resolve("../..");
if (!existsSync(join(checkout, ".stryker-tmp"))) {
  throw new Error(
    "This script rewrites the folder it runs in. Run `vp run test:mutation` instead.",
  );
}
const mutated = `packages/${process.env.OSECHI_MUTATED_PACKAGE}`;

for (const modules of globSync(["node_modules", "{apps,packages}/*/node_modules"], {
  cwd: checkout,
})) {
  symlinkSync(join(checkout, modules), modules);
}

const modelsOfTheUnmutatedCode = join(checkout, "formal");
rmSync("formal", { recursive: true });
symlinkSync(modelsOfTheUnmutatedCode, "formal");

const withDeclarations = "packages/core/build-declarations.whole.mjs";
renameSync("packages/core/build-declarations.mjs", withDeclarations);
writeFileSync(
  "packages/core/build-declarations.mjs",
  'export * from "./build-declarations.whole.mjs";\nexport function buildDeclarations() {}\n',
);
for (const file of globSync(`${mutated}/src/**/*.tsx`)) {
  writeFileSync(file, withConstantCallbacks(readFileSync(file, "utf8")));
}
execFileSync(process.execPath, [`${mutated}/build.mjs`], {
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

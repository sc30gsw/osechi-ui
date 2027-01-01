import { execFileSync } from "node:child_process";
import {
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, join, relative, resolve } from "node:path";
import { withQuestionsThatNeverChange } from "#/scripts/constant-questions.ts";

const checkout = resolve("../..");
if (basename(resolve("..")) !== ".stryker-tmp") {
  throw new Error(
    "This script rewrites the folder it runs in. Run `vp run test:mutation` instead.",
  );
}
const ownScope = "@osechi";
const mutated = `packages/${process.env.OSECHI_MUTATED_PACKAGE}`;

for (const modules of globSync(["node_modules", "{apps,packages}/*/node_modules"], {
  cwd: checkout,
})) {
  mkdirSync(modules);
  for (const module of readdirSync(join(checkout, modules))) {
    if (module !== ownScope) symlinkSync(join(checkout, modules, module), join(modules, module));
  }
  for (const own of globSync(`${modules}/${ownScope}/*`, { cwd: checkout })) {
    mkdirSync(join(modules, ownScope), { recursive: true });
    symlinkSync(resolve(relative(checkout, realpathSync(join(checkout, own)))), own);
  }
}

const modelsOfTheUnmutatedCode = join(checkout, "formal");
rmSync("formal", { recursive: true });
symlinkSync(modelsOfTheUnmutatedCode, "formal");

symlinkSync(join(checkout, ".agents"), ".agents");

const withDeclarations = "packages/core/build-declarations.whole.ts";
renameSync("packages/core/build-declarations.ts", withDeclarations);
writeFileSync(
  "packages/core/build-declarations.ts",
  'export * from "./build-declarations.whole.ts";\nexport function buildDeclarations() {}\n',
);
for (const file of globSync(`${mutated}/src/**/*.tsx`)) {
  writeFileSync(file, withQuestionsThatNeverChange(readFileSync(file, "utf8")));
}
execFileSync(process.execPath, [`${mutated}/build.ts`], {
  env: { ...process.env, NODE_ENV: "production" },
  stdio: "inherit",
});

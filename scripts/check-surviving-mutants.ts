import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import {
  addedTo,
  fileOf,
  isMeasuredBy,
  type MutationReport,
  survivorsIn,
} from "#/scripts/surviving-mutants.ts";
import mutationTests from "#/stryker.config.ts";

const name = process.env.OSECHI_MUTATED_PACKAGE ?? "form";
const part = process.env.OSECHI_MUTATED_PART;
const { values } = parseArgs({ options: { write: { type: "boolean", default: false } } });
const reportFile = join(repositoryRoot, `reports/mutation/${name}.json`);
const list = join(repositoryRoot, `scripts/surviving-mutants/${name}.txt`);

const report = JSON.parse(readFileSync(reportFile, "utf8")) as MutationReport;
const listed = existsSync(list) ? readFileSync(list, "utf8").split("\n").filter(Boolean) : [];
if (report.config.mutate.some((pattern) => /:\d+(:\d+)?-/.test(pattern))) {
  throw new Error("The report holds only some lines of a file. Measure whole files.");
}
const isOfAnotherPart = (survivor: string) =>
  !isMeasuredBy(report, survivor) && existsSync(join(repositoryRoot, fileOf(survivor)));
const found = survivorsIn(report);
if (values.write) {
  const written = [...listed.filter(isOfAnotherPart), ...found].toSorted();
  writeFileSync(list, written.map((survivor) => `${survivor}\n`).join(""));
}

const known = values.write ? found : listed.filter((survivor) => !isOfAnotherPart(survivor));
const added = addedTo(known, found);
const gone = known.filter((survivor) => !found.includes(survivor));
const writeTheList = `run "OSECHI_MUTATED_PACKAGE=${name}${part ? ` OSECHI_MUTATED_PART=${part}` : ""} vp run test:mutation" and then "OSECHI_MUTATED_PACKAGE=${name} node scripts/check-surviving-mutants.ts --write"`;

console.log(
  `${name}: ${found.length} changes survive the tests, ${known.length} are listed for the files measured.`,
);
for (const files of mutationTests.mutate.filter((pattern) => pattern.startsWith("!"))) {
  console.log(
    `Not measured: ${files.slice(1)}. No test of packages/${name} sees these files, and this job does not run the tests of other packages yet.`,
  );
}
if (gone.length > 0) {
  console.log(
    `\nThe report no longer holds these by their listed names, because a test catches them now or the code changed. To write the list again, ${writeTheList}:\n${gone.join("\n")}`,
  );
}
if (added.length > 0) {
  console.error(
    `\nNo test fails when the code changes like this. Add a test that does, or make the code simpler. Where the change makes no difference to a user, ${writeTheList}. Of those that differ only in the number at the end, at least one is new:\n${added.join("\n")}`,
  );
  process.exitCode = 1;
}

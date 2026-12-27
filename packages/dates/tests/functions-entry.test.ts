import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vite-plus/test";
import { descendants, moduleSpecifierOf, parse, ts } from "../../../scripts/syntax.ts";

const packageRoot = dirname(import.meta.dirname);
const dist = join(packageRoot, "dist");

function printedByNode(script: string): string {
  return execFileSync(process.execPath, ["--input-type=module", "--eval", script], {
    cwd: packageRoot,
    encoding: "utf8",
  }).trim();
}

function specifiersReachedFrom(entry: string, suffix: ".js" | ".d.ts"): string[] {
  const read = new Set<string>();
  const waiting = [entry];
  const specifiers = new Set<string>();
  for (const file of waiting) {
    if (read.has(file)) continue;
    read.add(file);
    for (const node of descendants(parse(file))) {
      const specifier = moduleSpecifierOf(node);
      if (specifier === undefined || !ts.isStringLiteral(specifier)) continue;
      specifiers.add(specifier.text);
      const target = join(dirname(file), specifier.text.replace(/\.js$/, suffix));
      if (specifier.text.startsWith("./") && existsSync(target)) waiting.push(target);
    }
  }
  return [...specifiers];
}

test("a plain Node process imports the functions entry and reads a date with it", () => {
  expect(
    printedByNode(
      `import * as dates from "@osechi/dates/functions";
console.log(JSON.stringify([Object.keys(dates).sort(), dates.toDateString(new Date(2021, 8, 13))]));`,
    ),
  ).toBe(
    '[["assignTime","clampDate","getDefaultClampedDate","getEndOfWeek","getFormattedDate","getMonthDays","getQuarterStart","getStartOfWeek","getTimeRange","isSameMonth","isTimeAfter","isTimeBefore","toDateString","toDateTimeString"],"2021-09-13"]',
  );
});

test.for([".js", ".d.ts"] as const)(
  "the %s files the functions entry reaches name no package and no JSX file",
  (suffix) => {
    const reached = specifiersReachedFrom(join(dist, `functions${suffix}`), suffix);

    expect(reached.length).toBeGreaterThan(0);
    expect(reached.filter((specifier) => !/^\.\/[^/]+\.js$/.test(specifier))).toEqual([]);
  },
);

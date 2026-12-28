import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const e2eFiles = globSync("apps/playground/tests/**/*.e2e.ts", { cwd: repositoryRoot }).sort();
const sectionCall = /\bshowsOnly\(([^)]*)\)/g;
const pageTests = globSync("apps/playground/tests/**/*.test.{ts,tsx}", {
  cwd: repositoryRoot,
}).sort();
const sectionsOfAnAddress = /\burlOfSections\(((?:[^()]|\([^()]*\))*)\)/g;
const wholePagePath =
  /\bwholePage(?:InParts)?\b|\blocation\.pathname\b|\bapp\.open\(|\bbaseUrl\b|\bbase\(|(?<!split\()["'`]\/["'`]|["'`]\/\?/;
const noPathGiven =
  /\bplaygroundUrl\(\s*\w+\s*,?\s*\)|\b(?:livePage|open(?:ed)?Hydrated)\(\s*\w+\s*,\s*\w+\s*,?\s*\)/;

function reopensForEachRun(text: string): boolean {
  return (
    !/\bshowsSections\(/.test(text) &&
    /\bfc\.(?:property|asyncProperty|commands)\(/.test(text) &&
    /\bplaygroundUrl\(|\bopen(?:ed)?Hydrated\(/.test(text)
  );
}

function sectionsWithoutAFile(
  calls: readonly string[],
  exists: (sectionFile: string) => boolean,
): string[] {
  return calls
    .flatMap((files) => [...files.matchAll(/"([^"]+Section\.tsx)"/g)].map(([, file = ""]) => file))
    .filter((file) => !exists(file))
    .map((file) => `${file} is no section file`);
}

function unknownInAddresses(text: string, exists: (sectionFile: string) => boolean): string[] {
  return sectionsWithoutAFile(
    [...text.matchAll(sectionsOfAnAddress)].map(([, given = ""]) => given),
    exists,
  );
}

function problemsWith(text: string, exists: (sectionFile: string) => boolean): string[] {
  const calls = [...text.matchAll(sectionCall)].map(([, files = ""]) => files);
  if (calls.length === 0) {
    return reopensForEachRun(text) ? ["name the sections its generated runs need"] : [];
  }
  return [
    ...(calls.length === 1 && /base\.extend\(\s*showsOnly\(/.test(text)
      ? []
      : ["call showsOnly once, as base.extend(showsOnly(...))"]),
    ...sectionsWithoutAFile(calls, exists),
    ...(wholePagePath.test(text) || noPathGiven.test(text)
      ? ["open every page through pagePath"]
      : []),
  ];
}

test(
  "every playground e2e file that shows only some sections names real section files and opens no other page",
  { tags: ["rule:playground-section-alone"] },
  () => {
    const problems = e2eFiles.flatMap((file) => {
      const path = join(repositoryRoot, file);
      return problemsWith(readFileSync(path, "utf8"), (section) =>
        existsSync(resolve(dirname(path), section)),
      ).map((problem) => `${file}: ${problem}`);
    });
    expect(problems).toEqual([]);
    expect(
      e2eFiles.filter((file) =>
        readFileSync(join(repositoryRoot, file), "utf8").includes("showsOnly("),
      ).length,
    ).toBeGreaterThan(0);
  },
);

test.each([
  ["a section no file holds", 'base.extend(showsOnly("../src/sections/NoSection.tsx"))'],
  ["two sets of sections", "base.extend(showsOnly()); other.extend(showsOnly())"],
  ["the whole page beside it", 'base.extend(showsOnly()); openHydrated(app, browser, "/")'],
  ["the whole page in parts beside it", "base.extend(showsOnly()); wholePageInParts.map(open)"],
  ["a page opened without a path", "base.extend(showsOnly()); openHydrated(app, browser)"],
  ["an address asked without a path", "base.extend(showsOnly()); playgroundUrl(app)"],
  ["an address built from the server's", "base.extend(showsOnly()); page.goto(`${app.baseUrl}/`)"],
  ["a test of the whole page", 'base.extend(showsOnly()); base("opens it", run)'],
  ["the path in a constant", 'base.extend(showsOnly()); const home = "/"; run(home)'],
  [
    "the page's own address without its sections",
    "base.extend(showsOnly()); frame.src = location.pathname",
  ],
  [
    "the whole page opened again for each generated run",
    "fc.assert(fc.property(steps, () => opened(page, playgroundUrl(app, pagePath))))",
  ],
  ["the page of app.open", "base.extend(showsOnly()); app.open(somewhere)"],
])(
  "a file that shows only some sections is refused with %s",
  { tags: ["rule:playground-section-alone"] },
  (_, text) => {
    expect(problemsWith(text, () => false)).toHaveLength(1);
  },
);

test(
  "every playground page test that opens only some sections names real section files",
  { tags: ["rule:playground-section-alone"] },
  () => {
    const problems = pageTests.flatMap((file) => {
      const path = join(repositoryRoot, file);
      return unknownInAddresses(readFileSync(path, "utf8"), (section) =>
        existsSync(resolve(dirname(path), section)),
      ).map((problem) => `${file}: ${problem}`);
    });

    expect(problems).toEqual([]);
    expect(
      unknownInAddresses(
        'urlOfSections(inject("playgroundUrl"), "../src/sections/NoSection.tsx")',
        () => false,
      ),
    ).toEqual(["../src/sections/NoSection.tsx is no section file"]);
  },
);

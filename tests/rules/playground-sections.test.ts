import { basename, join, matchesGlob } from "node:path";
import { expect, test } from "vite-plus/test";
import { descendants, exportsOf, isCallTo, parseAll, parseText, ts } from "#/scripts/syntax.ts";
import { repositoryRoot, trackedFiles } from "#/tests/support/workspace.ts";

const sectionFiles = "apps/playground/src/sections/*Section.tsx";

function placesItself(call: ts.CallExpression, name: string): boolean {
  const [section, order, ...rest] = call.arguments;
  return (
    call.parent.parent === call.getSourceFile() &&
    rest.length === 0 &&
    section !== undefined &&
    ts.isIdentifier(section) &&
    section.text === name &&
    order !== undefined &&
    ts.isNumericLiteral(order)
  );
}

function sectionProblems(file: string, source: ts.SourceFile): string[] {
  const name = basename(file, ".tsx");
  const found = exportsOf(source);
  const lists = source.statements.filter(
    (statement): statement is ts.ExportDeclaration =>
      ts.isExportDeclaration(statement) &&
      statement.moduleSpecifier === undefined &&
      statement.exportClause !== undefined &&
      ts.isNamedExports(statement.exportClause),
  );
  const listed = lists.flatMap(({ exportClause }) =>
    exportClause && ts.isNamedExports(exportClause)
      ? exportClause.elements.map(({ name: exported }) => exported.text)
      : [],
  );
  const { functions, types } = found;
  const remaining = [...found.others];
  for (const list of lists) {
    remaining.splice(remaining.indexOf(list.getText().split("\n")[0]), 1);
  }
  const others = [...remaining, ...listed];
  const extra = [...functions, ...types, ...others].filter((exported) => exported !== name);
  const calls = descendants(source).filter((node) => isCallTo(node, "placeOnPage"));
  const placed = calls.some((call) => placesItself(call, name));
  const namesPageOrder = descendants(source).some(
    (node) =>
      (ts.isIdentifier(node) || ts.isStringLiteralLikeNode(node)) && node.text === "pageOrder",
  );
  return [
    ...(functions.includes(name) || others.includes(name)
      ? []
      : [`${file}: export the section's component as ${name}.`]),
    ...(extra.length === 0
      ? []
      : [
          `${file}: export ${name} and nothing else; it also exports ${extra.join(", ")}. The glob in apps/playground/src/App.tsx counts every export of a section file as used, so fallow would report none of them unused. Move it to a module of its own.`,
        ]),
    ...(calls.length === 1 && placed
      ? []
      : [
          `${file}: set the section's order with one statement placeOnPage(${name}, <number>) after ${name}, so that vp check sees the call; it calls placeOnPage ${calls.length} times${placed ? "" : ", none of them that statement"}.`,
        ]),
    ...(namesPageOrder
      ? [
          `${file}: set the order only through placeOnPage(${name}, <number>); the file names pageOrder.`,
        ]
      : []),
  ];
}

test(
  "every playground section file exports only its component and sets its order with one statement placeOnPage(<its component>, <number>), so fallow sees an unused export nowhere else and vp check types every order",
  { tags: ["rule:playground-sections-page-order"] },
  () => {
    const files = trackedFiles().filter((file) => matchesGlob(file, sectionFiles));
    expect(files).toContain("apps/playground/src/sections/LoaderSection.tsx");
    const sources = parseAll(files.map((file) => join(repositoryRoot, file)));
    expect(files.flatMap((file, index) => sectionProblems(file, sources[index]))).toEqual([]);
  },
);

const loader = [
  'import { placeOnPage } from "#/src/section-order.ts";',
  "",
  "export function LoaderSection() {",
  "  return <section />;",
  "}",
  "",
  "placeOnPage(LoaderSection, 60);",
  "",
].join("\n");
const loaderFile = "apps/playground/src/sections/LoaderSection.tsx";

test.for([
  [
    "exports a helper beside its component",
    `${loader}export const unusedHelper = 1;\n`,
    "export LoaderSection and nothing else; it also exports unusedHelper.",
  ],
  [
    "exports a type beside its component",
    `${loader}export type Setup = string;\n`,
    "it also exports Setup.",
  ],
  [
    "exports its component under another name",
    loader.replaceAll("LoaderSection", "Loader"),
    "export the section's component as LoaderSection.",
  ],
  [
    "sets its order through Object.assign, which vp check does not type",
    loader.replace(
      "placeOnPage(LoaderSection, 60);",
      "Object.assign(LoaderSection, { pageOrder: 60 });",
    ),
    "it calls placeOnPage 0 times, none of them that statement.",
  ],
  [
    "sets its order as a property",
    loader.replace("placeOnPage(LoaderSection, 60);", "LoaderSection.pageOrder = 60;"),
    "the file names pageOrder.",
  ],
  [
    "calls placeOnPage twice",
    `${loader}placeOnPage(LoaderSection, 70);\n`,
    "it calls placeOnPage 2 times.",
  ],
  [
    "places another component",
    loader.replace("placeOnPage(LoaderSection, 60);", "placeOnPage(ButtonSection, 60);"),
    "none of them that statement.",
  ],
  [
    "places its component only when it renders",
    loader
      .replace("placeOnPage(LoaderSection, 60);", "")
      .replace("  return", "  placeOnPage(LoaderSection, 60);\n  return"),
    "none of them that statement.",
  ],
])("the section rule refuses a section file that %s", ([, text, said]) => {
  expect(sectionProblems(loaderFile, parseText(text, ".tsx")).join("\n")).toContain(said);
});

test("the section rule passes a section file that exports its component and places it once", () => {
  expect(sectionProblems(loaderFile, parseText(loader, ".tsx"))).toEqual([]);
});

test("the section rule passes a section file that exports its component in an export list", () => {
  const listed = loader
    .replace("export function", "function")
    .replace("\nplaceOnPage", "\nexport { LoaderSection };\nplaceOnPage");
  expect(sectionProblems(loaderFile, parseText(listed, ".tsx"))).toEqual([]);
});

test("the section rule refuses a section file that exports a name another export starts with, beside an export list", () => {
  const listed = loader
    .replace("export function", "function")
    .replace("\nplaceOnPage", "\nexport { LoaderSection };\nexport const e = 1;\nplaceOnPage");
  expect(sectionProblems(loaderFile, parseText(listed, ".tsx")).join("\n")).toContain(
    "it also exports e.",
  );
});

test("the section rule refuses a section file whose export list names a helper", () => {
  const listed = `${loader}const unusedHelper = 1;\nexport { unusedHelper };\n`;
  expect(sectionProblems(loaderFile, parseText(listed, ".tsx")).join("\n")).toContain(
    "it also exports unusedHelper.",
  );
});

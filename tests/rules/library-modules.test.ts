import { existsSync, globSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import { VARIABLES_MODULE } from "#/packages/core/build-pipeline.ts";
import { STYLEX_MODULE } from "#/packages/core/stylex-module.ts";
import { fontSmoothing } from "#/packages/core/src/font-smoothing.ts";
import { stylePropKeys, stylePropTable } from "#/packages/core/src/style-prop-table.ts";
import {
  themeModule,
  themeScalesModule,
  variableRows,
} from "#/packages/core/tests/built-library.ts";
import { loads } from "#/scripts/runtime-dependencies.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";
import { joinWrappedExports } from "#/scripts/barrel-statements.ts";
import { functionsFile, generatedFiles, writeCommand } from "#/scripts/core-barrel.ts";
import { tokensFile, tokenValues } from "#/scripts/tokens.ts";
import {
  calledDeclaration,
  constructedClass,
  descendants,
  exportsOf,
  fileOf,
  firstLine,
  isDomLibraryFile,
  isTypeOnlyImport,
  memberDeclarations,
  nameOf,
  namesGivenAnew,
  moduleSpecifierOf,
  openProgram,
  parse,
  parseAll,
  parseText,
  staticPropertyName,
  stringsIn,
  symbolOf,
  ts,
  unwrapped,
  virtualFile,
} from "#/scripts/syntax.ts";
import { layoutMembers } from "#/tests/support/primitive-rules/layout-reads.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import {
  componentLibraries,
  libraryPackages,
  repositoryRoot,
  scriptFiles,
} from "#/tests/support/workspace.ts";
import {
  authoringEntry,
  componentFile,
  components,
  definedVariablesOf,
  importedThroughASeam,
  libraries,
  librarySourceFiles,
  librarySources,
  libraryStyleModule,
  lineOf,
  mayName,
  partsHelper,
  partsHelperFile,
  relativePath,
  stylePropTableFile,
  stylesVariable,
  typedSource,
  variablesDefiner,
  variablesFile,
} from "#/tests/support/library-sources.ts";

const stylexRuntimeFunctions = ["attrs", "props"];

function stylexRuntimeCalls(source: ts.SourceFile): string[] {
  const callees = source.statements.flatMap((statement) => {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      statement.moduleSpecifier.text !== STYLEX_MODULE
    ) {
      return [];
    }
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) {
      return stylexRuntimeFunctions.map((runtime) => `${bindings.name.text}.${runtime}`);
    }
    return bindings && ts.isNamedImports(bindings)
      ? bindings.elements
          .filter(({ name, propertyName }) =>
            stylexRuntimeFunctions.includes((propertyName ?? name).text),
          )
          .map(({ name }) => name.text)
      : [];
  });
  return descendants(source).flatMap((node) =>
    ts.isCallExpression(node) && callees.includes(node.expression.getText())
      ? [node.expression.getText()]
      : [],
  );
}

const helperFile =
  /^(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.tsx?|[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.stylex\.ts|index\.ts)$/;
const tokenName = /^--osechi-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const exportsOfEveryLibrary = /(?:^|\/)scripts\/library-exports\.ts$/;
const libraryEntry = /(?:^|\/)src\/index\.ts$/;
const builtLibraryFile = "packages/core/tests/built-library.ts";
const fixturesFile = "packages/core/tests/fixtures.ts";
const collectedTableFolders = [
  "packages/core/tests/fixtures",
  "packages/core/tests/font-family",
  "packages/core/tests/shown-value",
  "tests/rules/shown-defaults",
];
const testDirectory = "tests";
const libraryCode = ["*.{ts,tsx,mjs,js}", "src/**/*.{ts,tsx,mjs,js}"];

const libraryTest = /^packages\/[^/]+\/tests\//;

const testTools = ["testing", "observe"];

function isTestToolInATest(file: string, dependency: string, specifier: string): boolean {
  return libraryTest.test(file) && testTools.some((tool) => specifier === `${dependency}/${tool}`);
}

const typesOf = /^@types\//;

type Loader = { seam: string; handedOnBy?: string };

const mayLoad = (file: string, { seam, handedOnBy }: Loader) =>
  file === seam || file === handedOnBy;

function loadsOutsideTheSeam(file: string, source: ts.SourceFile): string[] {
  return descendants(source).flatMap((node) => {
    const specifier = moduleSpecifierOf(node);
    if (!specifier || !ts.isStringLiteralLikeNode(specifier)) return [];
    return importedThroughASeam
      .filter(
        (entry) =>
          loads(entry.dependency, specifier.text) &&
          !mayLoad(file, entry) &&
          !isTestToolInATest(file, entry.dependency, specifier.text),
      )
      .map(
        ({ dependency, seam }) =>
          `${file}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${node.getText().split("\n")[0]} loads ${dependency}. Only ${seam} imports it; take what you need from that module.`,
      );
  });
}

function packageDirectoryOf(library: string, dependency: string): string {
  const owner = libraryPackages.find(({ manifest }) => manifest.name === library);
  if (!owner) throw new Error(`${library}: no library of this repository has this name.`);
  return realpathSync(join(owner.directory, "node_modules", dependency));
}

const seamDependencies = importedThroughASeam.map((entry) => ({
  ...entry,
  directory: packageDirectoryOf(entry.library, entry.dependency),
}));

function resolvesOutsideTheSeam(file: string): string[] {
  const source = typedSource(file);
  const where = (node: ts.Node) => `${relativePath(file)}:${lineOf(node)}: ${firstLine(node)}`;
  return descendants(source).flatMap((node) => {
    const specifier = moduleSpecifierOf(node);
    if (specifier === undefined) return [];
    if (!ts.isStringLiteralLikeNode(specifier)) {
      return [`${where(node)} loads a module it names at run time. Name it with a string literal.`];
    }
    const resolved = symbolOf(librarySources, specifier)?.declarations?.[0]?.resolve();
    if (resolved === undefined) {
      return [
        `${where(node)} names a module that resolves to no file, so nothing tells which package it loads. Import a module the library's program resolves, from a package its manifest names.`,
      ];
    }
    const resolvedFile = realpathSync(fileOf(resolved));
    const entryForApps = importedThroughASeam.find(
      ({ handedOnBy }) => handedOnBy === relativePath(resolvedFile),
    );
    if (entryForApps !== undefined) {
      return [
        `${where(node)} loads the entry that hands ${entryForApps.dependency} to apps. Take what you need from ${entryForApps.seam}.`,
      ];
    }
    return seamDependencies
      .filter(
        (entry) =>
          resolvedFile.startsWith(`${entry.directory}/`) && !mayLoad(relativePath(file), entry),
      )
      .map(
        ({ dependency, seam, directory }) =>
          `${where(node)} resolves to ${relative(directory, resolvedFile)} of ${dependency}. Only ${seam} loads it; take what you need from that module.`,
      );
  });
}

test("every module a source of a library loads resolves to a file, no source but its seam loads one that resolves inside a runtime dependency the allow-list names with one, however the specifier is spelt, and no source of a library loads a module it names at run time", () => {
  expect(librarySourceFiles.flatMap(resolvesOutsideTheSeam)).toEqual([]);
});

test("a module that hands a runtime dependency to apps holds nothing but exports of other modules", () => {
  const handedOn = importedThroughASeam.flatMap(({ handedOnBy }) => handedOnBy ?? []);
  const own = handedOn.flatMap((file) =>
    parse(join(repositoryRoot, file))
      .statements.filter(
        (statement) => !ts.isExportDeclaration(statement) || !statement.moduleSpecifier,
      )
      .map(
        (statement) =>
          `${file}: ${firstLine(statement)} is code of its own. Write it in the seam, and export it from here.`,
      ),
  );

  expect(handedOn).not.toEqual([]);
  expect(own).toEqual([]);
});

test(
  "no file but its seam loads a runtime dependency the allow-list names with one, by an import, an export, a dynamic import, a require or an import type",
  { tags: ["rule:file-seam-names-runtime"] },
  () => {
    const sources = parseAll(scriptFiles.map((file) => join(repositoryRoot, file)));
    const violations = scriptFiles.flatMap((file, index) =>
      loadsOutsideTheSeam(file, sources[index]),
    );
    const [{ dependency }] = importedThroughASeam;
    const linesFlaggedIn = (file: string, lines: readonly string[]) =>
      loadsOutsideTheSeam(file, parseText(lines.join("\n"), ".tsx")).map(
        (violation) => /^[^:]+:(\d+):/.exec(violation)?.[1],
      );
    const flagged = linesFlaggedIn("packages/core/src/Elsewhere.tsx", [
      `import { tabs } from "${dependency}/tabs";`,
      `import type { Primitive } from "${dependency}";`,
      `export { usePrimitive } from "${dependency}/primitive";`,
      `const later = await import("${dependency}");`,
      `const required = require("${dependency}");`,
      `type Handle = import("${dependency}/primitive").PrimitiveHandle<never>;`,
      'import { createBehaviour } from "#/src/headless.ts";',
      `const named = "${dependency}";`,
      `import { other } from "${dependency}-and-more";`,
    ]);
    const fromTestTools = testTools.map((tool) => `import { tool } from "${dependency}/${tool}";`);

    for (const { dependency: imported, seam } of importedThroughASeam) {
      expect(
        descendants(parse(join(repositoryRoot, seam))).some((node) => {
          const specifier = moduleSpecifierOf(node);
          return (
            specifier !== undefined &&
            ts.isStringLiteralLikeNode(specifier) &&
            loads(imported.replace(typesOf, ""), specifier.text)
          );
        }),
        `${seam} imports ${imported}`,
      ).toBe(true);
    }
    expect(violations).toEqual([]);
    expect(flagged).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(linesFlaggedIn("packages/core/src/Elsewhere.tsx", fromTestTools)).toEqual(["1", "2"]);
    expect(
      linesFlaggedIn("packages/core/tests/elsewhere.browser.test.tsx", [
        ...fromTestTools,
        `import { tabs } from "${dependency}/tabs";`,
      ]),
    ).toEqual(["3"]);
  },
);

test(
  "no source file of the library calls stylex.attrs or stylex.props",
  { tags: ["rule:component-one-shape-function"] },
  () => {
    const files = libraries.flatMap(({ source }) =>
      globSync("**/*.{ts,tsx}", { cwd: source }).map((entry) => join(source, entry)),
    );
    const sources = parseAll(files);
    const violations = files.flatMap((file, index) =>
      stylexRuntimeCalls(sources[index]).map(
        (callee) =>
          `${relativePath(file)}: call no ${callee}. ${partsHelper} in ${partsHelperFile} gives each part the classes of its ${stylesVariable} entry, and no file of the library calls the StyleX runtime, so a consumer installs none.`,
      ),
    );

    expect(files.length).toBeGreaterThan(components.length);
    expect(violations).toEqual([]);
  },
);

const keyboardPatternTest = "packages/core/tests/keyboard-patterns.browser.test.tsx";
const withoutAKeyboardPattern = {
  "packages/animated/src/StatusIcon.tsx": "a progress bar takes no focus",
  "packages/carousel/src/Carousel.tsx":
    "its indicators are tabs whose slides have the role group, and the tabs pattern wants a tabpanel",
  "packages/core/src/Collapse.tsx": "it is the region alone, and the app gives the button",
  "packages/core/src/Divider.tsx": "a separator takes no focus",
  "packages/core/src/ProgressSection.tsx": "a progress bar takes no focus",
  "packages/core/src/Rating.tsx":
    "its arrow keys only show the next rating, and Space or Enter chooses it, while the radio pattern wants an arrow key to choose",
  "packages/core/src/rating-radio.tsx": "it is a radio of Rating, whose arrow keys do not choose",
  "packages/core/src/RingProgress.tsx": "a progress bar takes no focus",
  "packages/core/src/ScrollArea.tsx": "the browser scrolls it, and the SDK has no pattern for it",
  "packages/core/src/SemiCircleProgress.tsx": "a progress bar takes no focus",
  "packages/core/src/TabsIndicator.tsx": "it is a mark beside the tabs, which Tabs checks",
  "packages/core/src/Toggle.tsx":
    "a button that stays pressed is one control, and the SDK has no pattern for it",
  "packages/core/src/button-behaviour.ts":
    "a button is one control, and the SDK has no pattern for it",
  "packages/core/src/ring-section.tsx": "a progress bar takes no focus",
  "packages/core/src/tell-agent-of-text.ts":
    "it tells an agent of a field that the browser draws, and adds no key",
  "packages/core/src/tooltip-base.ts":
    "a tooltip takes no focus, and the SDK has no pattern for it",
};
const headlessSeam = "packages/core/src/headless.ts";
const headlessModules = ["#/src/headless.ts", authoringEntry];
const attributesThatNameAControl = ["role", "type"];
const patternRoles = [
  "alertdialog",
  "checkbox",
  "combobox",
  "dialog",
  "listbox",
  "menu",
  "menubar",
  "radio",
  "radiogroup",
  "range",
  "slider",
  "switch",
  "tab",
  "tablist",
  "toolbar",
  "tree",
];

const sdk = importedThroughASeam.find(({ seam }) => seam === headlessSeam)?.dependency;
const sdkPrimitives = typedSource(join(repositoryRoot, headlessSeam)).statements.flatMap(
  (statement) =>
    ts.isExportDeclaration(statement) &&
    statement.moduleSpecifier !== undefined &&
    ts.isStringLiteral(statement.moduleSpecifier) &&
    statement.moduleSpecifier.text.startsWith(`${sdk}/`) &&
    statement.exportClause !== undefined &&
    ts.isNamedExports(statement.exportClause)
      ? statement.exportClause.elements.map(({ name }) => name.text)
      : [],
);

function takesASdkPrimitive(node: ts.Node): boolean {
  if (
    !ts.isImportDeclaration(node) ||
    isTypeOnlyImport(node.importClause) ||
    !ts.isStringLiteral(node.moduleSpecifier) ||
    !headlessModules.includes(node.moduleSpecifier.text)
  ) {
    return false;
  }
  const bindings = node.importClause?.namedBindings;
  return (
    bindings !== undefined &&
    ts.isNamedImports(bindings) &&
    bindings.elements.some(
      ({ isTypeOnly, name, propertyName }) =>
        !isTypeOnly && sdkPrimitives.includes((propertyName ?? name).text),
    )
  );
}

function namesAControl(node: ts.Node): boolean {
  return (
    (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) &&
    attributesThatNameAControl.includes(node.name.getText()) &&
    node.initializer !== undefined &&
    [node.initializer, ...descendants(node.initializer)].some(
      (part) => ts.isStringLiteral(part) && patternRoles.includes(part.text),
    )
  );
}

const buildsAControl = (source: ts.SourceFile) =>
  descendants(source).some((node) => takesASdkPrimitive(node) || namesAControl(node));

const filesWithACase = descendants(parse(join(repositoryRoot, keyboardPatternTest))).flatMap(
  (node) =>
    ts.isPropertyAssignment(node) && node.name.getText() === "builtBy"
      ? descendants(node.initializer).filter(ts.isStringLiteral)
      : [],
);

test("every source of a library that takes a primitive of the SDK, or names the role or the input type of a keyboard pattern, is what a case of the keyboard pattern test is built by, or has a reason to have none", () => {
  const built = librarySourceFiles
    .filter((file) => buildsAControl(typedSource(file)))
    .map(relativePath);
  const known = [
    ...filesWithACase.map(({ text }) => text),
    ...Object.keys(withoutAKeyboardPattern),
  ];

  expect(sdkPrimitives).toContain("tabs");
  expect(built.filter((file) => !known.includes(file))).toEqual([]);
  expect(known.filter((file) => !built.includes(file))).toEqual([]);
});

const styleElement = "style";
const styleSheetClass = "CSSStyleSheet";
const adoptedStyleSheets = "adoptedStyleSheets";
const elementNameAt: Record<string, number> = { createElement: 0, createElementNS: 1 };

function domMembersOf(node: ts.Node, wanted: readonly string[]): string[] {
  return memberDeclarations(librarySources, node, mayName(wanted)).flatMap((declaration) =>
    ts.isBindingElement(declaration)
      ? domMembersOf(declaration, wanted)
      : isDomLibraryFile(fileOf(declaration))
        ? [nameOf(declaration)]
        : [],
  );
}

function writesAStyle(node: ts.Node): boolean {
  if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
    return node.tagName.getText() === styleElement;
  }
  if (domMembersOf(node, [adoptedStyleSheets]).includes(adoptedStyleSheets)) return true;
  if (
    constructedClass(librarySources, node).some(
      ({ name, file }) => name === styleSheetClass && isDomLibraryFile(file),
    )
  ) {
    return true;
  }
  if (!ts.isCallExpression(node)) return false;
  return domMembersOf(unwrapped(node.expression), Object.keys(elementNameAt)).some((member) =>
    stringsIn(librarySources, node.arguments[elementNameAt[member] ?? -1]).some(
      (name) => name.toLowerCase() === styleElement,
    ),
  );
}

function styleWritesIn(file: string, source: ts.SourceFile): string[] {
  return descendants(source)
    .filter(writesAStyle)
    .map(
      (node) =>
        `${relativePath(file)}:${lineOf(node)}: ${firstLine(node)} writes a style element or a style sheet. Render LibraryStyle from ${libraryStyleModule}.`,
    );
}

test(
  "no source of a library but library-style.tsx renders a <style>, creates a style element, or constructs or adopts a style sheet",
  { tags: ["rule:source-library-packages-core"] },
  () => {
    expect(
      librarySourceFiles
        .filter((file) => relativePath(file) !== libraryStyleModule)
        .flatMap((file) => styleWritesIn(file, typedSource(file))),
    ).toEqual([]);
    expect(
      styleWritesIn(libraryStyleModule, typedSource(join(repositoryRoot, libraryStyleModule))),
    ).toHaveLength(1);
  },
);

test.for([
  ["a default export", ["export default getComputedStyle;"], "default"],
  ["a renamed export", ["export { getComputedStyle as styleOf };"], "styleOf"],
  ["an export named by a string", ['export { getComputedStyle as "styleOf" };'], "styleOf"],
  ["a destructured global", ["export const { getComputedStyle: styleOf } = window;"], "styleOf"],
  [
    "a renamed import of another module",
    [
      "export const { getComputedStyle } = window;",
      "import { getComputedStyle as styleOf } from FIRST;\nexport { styleOf };",
    ],
    "styleOf",
  ],
  [
    "a default import of another module",
    ["export default getComputedStyle;", "import styleOf from FIRST;\nexport { styleOf };"],
    "styleOf",
  ],
] as const)("a member that %s gives another name is still read", ([, texts, name]) => {
  const files: string[] = [];
  const addFile = (text: string) => {
    files.push(virtualFile(text, ".ts"));
    return `"./${basename(files.at(-1) ?? "")}"`;
  };
  let last = "";
  for (const text of texts) last = addFile(text.replace("FIRST", last));
  addFile(
    `import * as given from ${last};\nexport const read = (element: Element) => given.${name}(element);`,
  );
  const program = openProgram(files);
  try {
    const sources = files.flatMap((file) => program.sourceFile(file) ?? []);
    const renamed = namesGivenAnew(program, sources);
    const read = sources
      .flatMap(descendants)
      .filter(
        (node) =>
          ts.isPropertyAccessExpression(node) &&
          memberDeclarations(program, node, (member) => renamed.has(member)).length > 0,
      );
    expect(read.map((node) => node.getText())).toEqual([`given.${name}`]);
  } finally {
    program.dispose();
  }
});

const layoutReadsAtTheEvent: readonly { file: string; reason: string }[] = [
  {
    file: "packages/animated/src/internal-expanding-status-place.ts",
    reason:
      "it reads the size of the screen and the width of the status before any zoom each time the observer tells where the status of an open card stands, so that the card stays inside the screen",
  },
  {
    file: "packages/core/src/app-shell-handle.tsx",
    reason:
      "it reads how large the section is, its scale and its writing direction at each press, move and key, and tells its size again at each change of the section's box",
  },
  {
    file: "packages/carousel/src/internal-carousel-jump.ts",
    reason:
      "it reads where the next slide rests as autoplay shows it, so that the slides are there before the behaviour would scroll to it",
  },
  {
    file: "packages/carousel/src/internal-carousel-keys.ts",
    reason:
      "it reads at each key whether a box in the slide has room to scroll, so that the box keeps the key",
  },
  {
    file: "packages/core/src/after-transitions.ts",
    reason:
      "it reads the element's style when a change has settled, so the engine has started the transitions it then waits for or cancels",
  },
  {
    file: "packages/core/src/compare-slider-pointer.ts",
    reason:
      "it reads where the slider lies at each move of the mouse, so that the divider goes under the pointer",
  },
  {
    file: "packages/core/src/cascader-hover.ts",
    reason:
      "it reads where the next column stands each time the pointer moves on its way to it, to keep that way open",
  },
  {
    file: "packages/core/src/create-cropper-gesture.ts",
    reason:
      "it reads where the viewport is at each pinch and tap, so that the place under the fingers is the one on the page then",
  },
  {
    file: "packages/core/src/create-floating.ts",
    reason:
      "it reads the target, the panel and the page each time the behaviour places an open panel, which it does again on a scroll, a resize and a change of either box",
  },
  {
    file: "packages/core/src/create-layer-motion.ts",
    reason:
      "it reads how far a closing layer has faded as it opens again, so that it enters from there",
  },
  {
    file: "packages/core/src/create-tree-drag.ts",
    reason:
      "it reads the row under the pointer at each step of a drag, to tell whether the drop goes before it, after it or inside it",
  },
  {
    file: "packages/core/src/create-text-fit.ts",
    reason:
      "it measures the text at each change of the field, its text, its width or the fonts, in an engine whose stylesheet cannot size a field to its text or its placeholder",
  },
  {
    file: "packages/core/src/create-pills-reorder.ts",
    reason:
      "it reads which half of a pill the pointer is over each time a dragged pill moves on it, and the way the text runs at a drag and at an arrow key",
  },
  {
    file: "packages/core/src/drawer-gesture-target.ts",
    reason:
      "it reads at each press what is under the finger, how far it is scrolled and where the Drawer is, so that the pull starts from there",
  },
  {
    file: "packages/core/src/grow-to-content.ts",
    reason:
      "it reads the content's height as a panel opens, once Solid has mounted the content that the behaviour measured without",
  },
  {
    file: "packages/core/src/floating-indicator-place.ts",
    reason:
      "it reads where the target of an indicator lies in its parent as it is chosen, as it or the parent is resized, and when the children or the direction of the page change or a transition around the parent ends",
  },
  {
    file: "packages/core/src/marquee-copies.ts",
    reason:
      "it reads the length of the content and the room around it when either changes its size, to know how many copies fill it",
  },
  {
    file: "packages/core/src/measured-style.ts",
    reason:
      "it reads whether the caller hides the part as an expand starts or its style changes, so that a hidden part is not laid out as a block",
  },
  {
    file: "packages/core/src/overflow-list-sizes.ts",
    reason:
      "it reads the width of the list and of each item when a resize or a change of the items asks how many fit",
  },
  {
    file: "packages/core/src/scroll-sideways.ts",
    reason:
      "it reads where a column stands once it is shown, to bring it into view in a list too narrow for it",
  },
  {
    file: "packages/core/src/tree-item.ts",
    reason:
      "it reads at each arrow key which way the tree runs, so that the key opens towards the text",
  },
  {
    file: "packages/core/src/place-over-tab.ts",
    reason:
      "it reads where the tab that was selected stands as the selection leaves it, so that the mark starts to slide from there",
  },
  {
    file: "packages/core/src/popover-scroll-area-gutter.ts",
    reason:
      "it reads the padding around the area as the area comes to the page and each time the element that has it changes its size, so that the scrollbar lies over it",
  },
  {
    file: "packages/core/src/press-origin.ts",
    reason:
      "it reads where the part is as a pointer presses it, so that the part shrinks towards the pointer and stays under it",
  },
  {
    file: "packages/core/src/radio-arrows.ts",
    reason:
      "it reads the direction of the card at each arrow key, which decides the card beside it, and whether a card shows, which a group of cards also asks each time a card or its size changes",
  },
  {
    file: "packages/core/src/scroller-clear-area.ts",
    reason:
      "it reads at each focus from the keyboard how much of the focused element a control covers, and at each change of the direction which way the scroller reads",
  },
  {
    file: "packages/core/src/scroll-area-extents.ts",
    reason:
      "it reads how far the viewport is scrolled at each scroll, each time the behaviour measures it and at each change of the direction of text, to tell which edges it is at",
  },
  {
    file: "packages/core/src/content-height.ts",
    reason:
      "it reads the height of its content once, as the content is added, so that the control is there in the first frame, and hears of each later height from the observer",
  },
  {
    file: "packages/core/src/scroll-aim.ts",
    reason:
      "it reads where the view and its end are at each scroll, as a scroll ends and around each measuring of a row, to tell whether to go to the end or to the row again",
  },
  {
    file: "packages/core/src/step-over-disabled.ts",
    reason: "it reads the list's direction at each key, to tell which arrow moves forward",
  },
  {
    file: "packages/dates/src/internal-time-picker-dropdown.tsx",
    reason:
      "it reads whether the chosen number is in view as the value changes, so that a list scrolls only to a number that is out of view",
  },
  {
    file: "packages/core/src/tooltip-hover.ts",
    reason:
      "it reads where the target and the tooltip are as the pointer leaves one of them, to keep the way between the two open",
  },
  {
    file: "packages/core/src/tour-measure.ts",
    reason:
      "it reads where the target, the tooltip and a beacon are in each frame a step shows, so that the tour stays with a target that moves for any reason, such as a scroll, a zoom or an animation around it",
  },
  {
    file: "packages/core/src/tour-placement.ts",
    reason: "it reads the size of the page in each frame that places a tooltip or a beacon",
  },
  {
    file: "packages/core/src/tour-target.ts",
    reason:
      "it reads as a step opens whether its target is all in view of the window and of each box that scrolls around it, so that a target in view is not scrolled",
  },
  {
    file: "packages/core/src/TooltipFloating.tsx",
    reason:
      "it reads the size of the tooltip and of the page each time the pointer moves, to keep the tooltip in view",
  },
  {
    file: "packages/core/src/reorder-items.ts",
    reason:
      "it reads where the items of a list are before and after each step of a move, to slide them, and as the page scrolls during a drag, to keep the item under the pointer",
  },
  {
    file: "packages/data-grid/src/autosize-columns.ts",
    reason:
      "it reads how wide the content of the columns is when the app or a double press asks to fit them",
  },
  {
    file: "packages/data-grid/src/internal-column-resize.ts",
    reason:
      "it reads where the edge of the header is at each step of a drag, after the page has the new width, so that the guide stands on it",
  },
  {
    file: "packages/data-grid/src/internal-sticky-layout.ts",
    reason:
      "it reads how far the columns are scrolled at each scroll and each change of size, to tell which pinned side has columns under it",
  },
];

const layoutReadsOfTheSeam: readonly string[] = ["isRTL"];

function readsLayoutThroughTheSeam(node: ts.Node): boolean {
  const called = ts.isCallExpression(node) ? calledDeclaration(librarySources, node) : undefined;
  return (
    called !== undefined &&
    layoutReadsOfTheSeam.includes(nameOf(called)) &&
    seamDependencies.some(({ directory }) => fileOf(called).startsWith(`${directory}/`))
  );
}

function layoutReadsIn(file: string): string[] {
  return descendants(typedSource(file))
    .filter(
      (node) =>
        domMembersOf(node, layoutMembers).some((member) => layoutMembers.includes(member)) ||
        readsLayoutThroughTheSeam(node),
    )
    .map(
      (node) =>
        `${relativePath(file)}:${lineOf(node)}: ${firstLine(node)} reads layout, and keeps what it read when a stylesheet or a resize changes the layout later. Read it at the event that needs it, in a module of layoutReadsAtTheEvent with its reason.`,
    );
}

test(
  "no source of a library reads a layout member but the modules that read it at the event that needs it, each with its reason, and each of those reads one",
  { tags: ["rule:what-public-primitive-runs"] },
  () => {
    const atTheEvent = layoutReadsAtTheEvent.map(({ file }) => file);

    expect(
      librarySourceFiles
        .filter((file) => !atTheEvent.includes(relativePath(file)))
        .flatMap(layoutReadsIn),
    ).toEqual([]);
    for (const { file, reason } of layoutReadsAtTheEvent) {
      expect(
        layoutReadsIn(join(repositoryRoot, file)),
        `${file} is listed because ${reason}, so it reads a layout member, or its entry goes`,
      ).not.toEqual([]);
    }
  },
);

test("every other source file is the barrel, a component's variables, a StyleX definition, or a kebab-case module, with JSX or without", () => {
  const violations = libraries.flatMap(({ source }) =>
    readdirSync(source)
      .filter(
        (entry) =>
          !componentFile.test(entry) && !helperFile.test(entry) && !VARIABLES_MODULE.test(entry),
      )
      .map(
        (entry) =>
          `${relativePath(join(source, entry))}: name it Component.tsx for a component, Component.variables.ts for its variables, kebab-case.ts or kebab-case.tsx for a module, or name.stylex.ts for StyleX variables.`,
      ),
  );

  expect(violations).toEqual([]);
});

const barrelLine = /^export \{ [^}]+ \} from "([^"]+)";$/;

function moduleNameOf(file: string): string {
  return basename(file).replace(/\.tsx?$/, "");
}

test(
  "the barrel exports every component and its props type once, and by name what other modules give consumers, one line per module in the order of the module names, and nothing else",
  { tags: ["rule:component-one-shape-function", "rule:component-rendered-app-source"] },
  () => {
    for (const { source } of libraries) {
      const barrel = join(source, "index.ts");
      const where = relativePath(barrel);
      const names = components
        .filter(({ file }) => file.startsWith(source))
        .map(({ name }) => name)
        .sort();
      const lines = joinWrappedExports(readFileSync(barrel, "utf8")).trim().split("\n");
      const files = lines.map((line) => {
        const specifier = barrelLine.exec(line)?.[1];
        return specifier === undefined ? undefined : fileNamedBy(barrel, specifier);
      });
      const modules = files.map((file) => (file === undefined ? undefined : moduleNameOf(file)));
      const notModules = files.filter(
        (file) =>
          file !== undefined &&
          (dirname(file) !== source ||
            (!names.includes(moduleNameOf(file)) && !helperFile.test(basename(file)))),
      );

      expect(
        lines.filter((_, index) => files[index] === undefined),
        `${where}: write each line as export { names } from "<specifier of a module in src>";`,
      ).toEqual([]);
      expect(modules, `${where}: order the lines by module name`).toEqual(
        modules.toSorted(
          (one, other) => Number((one ?? "") > (other ?? "")) - Number((one ?? "") < (other ?? "")),
        ),
      );
      expect(new Set(modules).size, `${where}: re-export each module on one line`).toBe(
        modules.length,
      );
      expect(
        notModules.map((file) => (file === undefined ? "" : relativePath(file))),
        `${where}: re-export only components and kebab-case modules of src`,
      ).toEqual([]);
      expect(
        lines.flatMap((line, index) => {
          const module = modules[index];
          return module !== undefined && names.includes(module) ? [[module, line]] : [];
        }),
        where,
      ).toEqual(
        names.map((name) => [
          name,
          expect.stringMatching(
            new RegExp(`^export \\{ ${name}, type ${name}Props \\} from "[^"]+";$`),
          ),
        ]),
      );
    }
  },
);

test(
  `the barrel and the README's components of every component library are what ${writeCommand} writes`,
  { tags: ["rule:component-barrel-generated"] },
  () => {
    const generated = generatedFiles();

    expect(generated.map(({ file }) => file).toSorted()).toEqual(
      libraries
        .flatMap(({ source, directory }) => [
          join(source, "index.ts"),
          ...[join(directory, functionsFile)].filter((file) => existsSync(file)),
          join(directory, "README.md"),
        ])
        .map(relativePath)
        .toSorted(),
    );
    for (const { file, text } of generated) {
      expect(
        readFileSync(join(repositoryRoot, file), "utf8"),
        `${file} is generated: run ${writeCommand}`,
      ).toBe(text);
    }
  },
);

test("every public token is named --osechi-*, is used by the library's source or the scale of a style prop, a variable or a theme key, and is defined once", () => {
  const scalesOfStyleProps = [
    ...[...Object.values(stylePropTable), ...variableRows.map(({ row }) => row)].flatMap((row) =>
      "scale" in row && row.scale !== undefined ? [row.scale] : [],
    ),
    ...Object.values(themeScalesModule.scaleOfThemeKey),
  ];
  const defined = Object.keys(tokenValues());
  const usedByStyleProps = defined.filter((name) =>
    scalesOfStyleProps.some((scale) => name.startsWith(`--osechi-${scale}-`)),
  );
  const used = [
    ...usedByStyleProps,
    ...themeModule.themeTokens.map(({ token }) => token),
    ...fontSmoothing.map(({ token }) => token),
    ...librarySourceFiles.flatMap((file) =>
      [...readFileSync(file, "utf8").matchAll(/tokens\["([^"]+)"\]/g)].map(([, name]) => name),
    ),
  ];

  expect(
    defined.filter((name) => !tokenName.test(name)),
    `token names in ${tokensFile}`,
  ).toEqual([]);
  expect(
    defined.filter((name) => !used.includes(name)),
    `tokens in ${tokensFile} that no file of a library uses and no scale of a style prop, a variable or a theme key covers`,
  ).toEqual([]);
  expect(
    used.filter((name) => !defined.includes(name)),
    `tokens used but not defined in ${tokensFile}`,
  ).toEqual([]);
});

const coreSources = join(repositoryRoot, "packages/core");

function readsTheCore(file: string): boolean {
  return (
    file.startsWith(`${coreSources}/`) ||
    descendants(parse(file)).some((node) => {
      const specifier = moduleSpecifierOf(node);
      return (
        specifier !== undefined &&
        ts.isStringLiteralLikeNode(specifier) &&
        loads("@osechi/core", specifier.text)
      );
    })
  );
}

function listsOfStylePropsIn(file: string, names: string[]): { line: number; listed: string[] }[] {
  const source = parse(file);
  return descendants(source).flatMap((node) => {
    const items = ts.isArrayLiteralExpression(node)
      ? node.elements
      : ts.isCallExpression(node) || ts.isNewExpression(node)
        ? (node.arguments ?? [])
        : [];
    const listed = items.flatMap((item) =>
      ts.isStringLiteralLikeNode(item) && names.includes(item.text) ? [item.text] : [],
    );
    if (listed.length < 2) return [];
    return [{ line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1, listed }];
  });
}

test("no array or argument list of a module of the core, or of one that imports it, names two or more style props, but in the style-prop table", () => {
  const names: string[] = stylePropKeys;
  const violations = componentLibraries.flatMap(({ directory }) =>
    globSync(libraryCode, { cwd: directory })
      .map((path) => join(directory, path))
      .filter((file) => relativePath(file) !== stylePropTableFile && readsTheCore(file))
      .flatMap((file) =>
        listsOfStylePropsIn(file, names).map(
          ({ line, listed }) =>
            `${relativePath(file)}:${line}: this list names the style props ${listed.join(", ")}. Read them from the table in ${stylePropTableFile} instead of listing them again.`,
        ),
      ),
  );

  expect(names.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

const focusRingOffsets = ["outside", "flush", "overTheLine", "inside"].map(
  (offset) => `focusRing.${offset}`,
);
const focusRingDeclarations: Readonly<Record<string, readonly string[]>> = {
  outlineColor: ["focusRing.color"],
  outlineOffset: focusRingOffsets,
  outlineStyle: [
    '{default:"none",":focus-visible":"solid"}',
    '{default:"none",[focusedDatetime]:"solid",":focus-visible":"solid"}',
  ],
  outlineWidth: ["focusRing.width"],
};

const errorColor = 'tokens["--osechi-color-error"]';
const statusColors = [
  errorColor,
  '`var(--osechi-color-success, ${tokens["--osechi-color-teal-8"]})`',
];

function valuesByCondition(node: ts.Expression | undefined): Readonly<Record<string, string>> {
  if (node === undefined || !ts.isObjectLiteralExpression(node)) return {};
  return Object.fromEntries(
    node.properties.flatMap((property): [string, string][] =>
      ts.isPropertyAssignment(property)
        ? [
            [
              (staticPropertyName(property) ?? property.name.getText()).replace(
                /^\[data-with-error-styles\]/,
                "",
              ),
              property.initializer.getText(),
            ],
          ]
        : [],
    ),
  );
}

const withNoError = ":not(:user-invalid, [data-error]";
const focusesOfAField = {
  ":focus-visible": `:focus-visible${withNoError}`,
  "[focusedDatetime]": `[\`\${focusedDatetime}${withNoError}`,
  "[fieldInside]": `[\`\${fieldInside}${withNoError}`,
} as const;
const statesOfAField = [":user-invalid", "[data-error]", "[data-success]"];
const errorStates = [":user-invalid", "[data-error]"];
const thinLines = ['"0.0625rem"', "inlineControlLengths.border"];
const offsetsOnTheBox = ["focusRing.flush", "focusRing.overTheLine"];

function statesIn(condition: string): readonly string[] {
  const [given] = condition.split(":not(");
  return statesOfAField.filter((state) => given.includes(state));
}

function growsOnEveryFocus(width: string, focuses: readonly string[]): boolean {
  const written = width.replace(/\s+/g, "").replace(",}", "}");
  const focused = focuses.map((focus) => {
    const key = focus.startsWith("[") ? focus : `"${focus}"`;
    return `,${key}:focusRing.width`;
  });
  return thinLines.some((thin) => written === `{default:${thin}${focused.join("")}}`);
}

function isTheLineOfAField(outlines: ReadonlyMap<string, ts.Expression>): boolean {
  const { default: color, ...colors } = valuesByCondition(outlines.get("outlineColor"));
  const offset = outlines.get("outlineOffset");
  const offsets = valuesByCondition(offset);
  const restingOffset = offsets.default ?? offset?.getText() ?? "";
  const { default: resting, ...widths } = valuesByCondition(outlines.get("outlineWidth"));
  const focuses = Object.entries(focusesOfAField).filter(([focus]) => focus in widths);
  const focusNames = focuses.map(([focus]) => focus);
  const lines = Object.entries(colors).filter(([, value]) => value !== "focusRing.color");
  const states = lines.flatMap(([when]) => statesIn(when));
  const thickened = Object.entries(widths).filter(([when]) => !focusNames.includes(when));
  const widened = thickened.flatMap(([when]) => statesIn(when));
  return (
    outlines.size === 4 &&
    outlines.get("outlineStyle")?.getText() === '"solid"' &&
    [restingOffset, ...Object.values(offsets)].every((each) => focusRingOffsets.includes(each)) &&
    [":user-invalid", "[data-error]"].every(
      (state) =>
        colors[state] === errorColor && offsetsOnTheBox.includes(offsets[state] ?? restingOffset),
    ) &&
    lines.every(([, value]) => statusColors.includes(value)) &&
    Object.entries(colors)
      .filter(([, value]) => value === "focusRing.color")
      .every(([when]) => focuses.some(([, start]) => when.startsWith(start))) &&
    (color === "focusRing.color" ||
      (color === '"transparent"' &&
        focuses.every(([, start]) =>
          Object.entries(colors).some(
            ([when, value]) => when.startsWith(start) && value === "focusRing.color",
          ),
        ))) &&
    resting === '"0px"' &&
    focusNames.includes(":focus-visible") &&
    focusNames.every((focus) => widths[focus] === "focusRing.width") &&
    states.every((state) => widened.includes(state)) &&
    thickened.every(([, width]) => growsOnEveryFocus(width, focusNames))
  );
}

function areWidthsOfAField(
  written: ts.Expression | undefined,
  focus: ":focus" | undefined,
): boolean {
  const { default: resting, ...given } = valuesByCondition(written);
  const others = Object.entries(given).filter(([when]) => when !== focus);
  const lines =
    focus === undefined
      ? thinLines
      : thinLines.map((thin) => `{default:${thin},"${focus}":focusRing.width}`);
  return (
    resting === '"0px"' &&
    (focus === undefined || given[focus] === "focusRing.width") &&
    others.length > 0 &&
    others.every(
      ([when, value]) =>
        errorStates.includes(when) && lines.includes(value.replace(/\s+/g, "").replace(",}", "}")),
    )
  );
}

function isTheLineUnderAFocusSetting(outlines: ReadonlyMap<string, ts.Expression>): boolean {
  const widths = outlines.get("outlineWidth");
  return (
    outlines.size === 1 &&
    ([":focus", undefined] as const).some((focus) => areWidthsOfAField(widths, focus))
  );
}

type OtherOutline = {
  readonly file: string;
  readonly property: string;
  readonly value: string;
  readonly color?: string;
  readonly alone: boolean;
  readonly reason: string;
};

const otherwiseOutlined: readonly OtherOutline[] = [
  {
    file: "packages/core/src/AngleSlider.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason:
      "a press moves focus to the root so that the next key reaches the thumb: it is no tab stop, and the thumb takes the ring with that key",
  },
  {
    file: "packages/animated/src/DeviceFrame.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "what is in the screen would cover a ring on it",
  },
  {
    file: "packages/animated/src/DeviceFrame.tsx",
    property: "outlineStyle",
    value: '{default:"none",":has(>:focus-visible)":"solid"}',
    alone: false,
    reason: "the frame draws the ring while its screen holds the keyboard's focus",
  },
  {
    file: "packages/core/src/Chip.tsx",
    property: "outlineStyle",
    value: '"var(--chip-outline)"',
    alone: false,
    reason:
      "its input lies unseen over the label, so the label takes the ring while the input has the focus of the keyboard",
  },
  {
    file: "packages/core/src/CompareSlider.tsx",
    property: "outlineStyle",
    value: '{default:"none",":has(>*>[data-hidden]:focus-visible)":"solid"}',
    alone: false,
    reason:
      "without its handle the divider has nothing to draw a ring around, so the whole slider takes it while the unseen handle has the focus of the keyboard",
  },
  {
    file: "packages/core/src/color-slider-look.ts",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "the root has the focus and its thumb draws the ring, where the value is",
  },
  {
    file: "packages/core/src/color-slider-look.ts",
    property: "outlineStyle",
    value: '"var(--color-slider-outline)"',
    alone: false,
    reason: "the thumb takes the ring while the root has the focus of the keyboard",
  },
  {
    file: "packages/core/src/PillsInputField.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "the box around it draws the ring",
  },
  {
    file: "packages/core/src/PopoverDropdown.tsx",
    property: "outline",
    value: '{default:null,":focus":{default:"none",[forcedColors]:edge},[forcedColors]:edge}',
    alone: true,
    reason:
      "a dropdown is no control and no tab stop: a script moves focus to it when nothing inside takes it, and a ring around the whole surface would point at nothing a user can press. Forced colours drop its shadow, so a line of the text colour is its only edge there",
  },
  {
    file: "packages/core/src/Rating.tsx",
    property: "outlineStyle",
    value: '"var(--rating-outline)"',
    alone: false,
    reason:
      "its inputs lie unseen over the symbols, so the group of a symbol takes the ring while one of them has the focus of the keyboard",
  },
  {
    file: "packages/core/src/ScrollArea.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "its content and scrollFade would hide a ring on the viewport",
  },
  {
    file: "packages/core/src/ScrollArea.tsx",
    property: "outlineStyle",
    value: '{default:"none",":has(>:focus-visible)":"solid"}',
    alone: false,
    reason: "the root draws the ring while its viewport holds the keyboard's focus",
  },
  {
    file: "packages/core/src/SegmentedControl.tsx",
    property: "outlineStyle",
    value: '"var(--sc-outline)"',
    alone: false,
    reason:
      "its input lies unseen behind the label, so the label takes the ring while the input has the focus of the keyboard",
  },
  {
    file: "packages/core/src/slider-look.ts",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason:
      "a press moves focus to the root so that the next key reaches the thumb: it is no tab stop, and the thumb takes the ring with that key",
  },
  {
    file: "packages/core/src/Switch.tsx",
    property: "outlineStyle",
    value: '"var(--switch-outline)"',
    alone: false,
    reason:
      "its input lies unseen over the track, so the track takes the ring while the input has the focus of the keyboard",
  },
  {
    file: "packages/core/src/FlatTreeNode.tsx",
    property: "outline",
    value: '{default:null,":focus":"none"}',
    alone: true,
    reason: "the row of the node draws its ring, so that the ring leaves out the nodes in it",
  },
  {
    file: "packages/core/src/FlatTreeNode.tsx",
    property: "outlineStyle",
    value: '{default:"none",[focused]:"solid"}',
    color: '{default:focusRing.color,[selected]:primaryColors["9"]}',
    alone: false,
    reason:
      "the row takes the ring while the node around it has the focus of the keyboard, in a colour that stands out from the background of a selected one",
  },
  {
    file: "packages/core/src/FlatTreeNode.tsx",
    property: "outlineStyle",
    value: '{default:"none",[everyFocus]:"solid"}',
    alone: true,
    reason: "a theme shows the ring at every focus, which the node around the row takes",
  },
  {
    file: "packages/core/src/FlatTreeNode.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "a theme shows no ring",
  },
  {
    file: "packages/core/src/Tree.tsx",
    property: "outline",
    value: '{default:null,":focus":"none"}',
    alone: true,
    reason: "the row of the node draws its ring, so that the ring leaves out the nodes in it",
  },
  {
    file: "packages/core/src/Tree.tsx",
    property: "outlineStyle",
    value: '{default:"none",[focused]:"solid",[dropInside]:"solid"}',
    color:
      '{default:focusRing.color,[selected]:primaryColors["9"],[dropInside]:primaryColors["9"]}',
    alone: false,
    reason:
      "the row takes the ring while the node around it has the focus of the keyboard, and marks the node that a drop goes into, in a colour that stands out from the background of a selected one",
  },
  {
    file: "packages/core/src/Tree.tsx",
    property: "outlineStyle",
    value: '{default:"none",[everyFocus]:"solid",[dropInside]:"solid"}',
    alone: true,
    reason: "a theme shows the ring at every focus, which the node around the row takes",
  },
  {
    file: "packages/core/src/Tree.tsx",
    property: "outlineStyle",
    value: '{default:"none",[dropInside]:"solid"}',
    alone: true,
    reason: "a theme shows no ring, but the node that a drop goes into keeps its mark",
  },
  {
    file: "packages/animated/src/ExpandingStatus.tsx",
    property: "outlineStyle",
    value: '{default:"none",[focused]:"solid"}',
    alone: false,
    reason: "the surface grows around its target and takes the ring for it",
  },
  {
    file: "packages/animated/src/ExpandingStatusTarget.tsx",
    property: "outlineStyle",
    value: '"none"',
    alone: true,
    reason: "the surface around it, which clips what is in it as it moves, draws the ring",
  },
  {
    file: "packages/core/src/tooltip-look.ts",
    property: "outline",
    value: '{default:null,[forcedColors]:"0.0625remsolidCanvasText"}',
    alone: true,
    reason:
      "a tooltip takes no focus, and forced colours drop its shadow, so a line of the text colour is its only edge there",
  },
  {
    file: "packages/core/src/TourTooltip.tsx",
    property: "outline",
    value: '{default:null,":focus":{default:"none",[forcedColors]:edge},[forcedColors]:edge}',
    alone: true,
    reason:
      "the tooltip is no control and no tab stop: the tour moves focus to it as a step opens, and a ring around the whole surface would point at nothing a user can press. Forced colours drop its shadow, so a line of the text colour is its only edge there",
  },
  {
    file: "packages/data-grid/src/DataGridSelectionBar.tsx",
    property: "outline",
    value: '{default:null,[floats]:{default:null,[forcedColors]:"0.0625remsolidCanvasText"}}',
    alone: true,
    reason:
      "the bar takes no focus, and forced colours drop the shadow of a floating one, so a line of the text colour is its only edge there",
  },
  {
    file: "packages/dates/src/TimePicker.tsx",
    property: "outline",
    value: '"none"',
    alone: true,
    reason:
      "a field of the time shows its focus by the colours of its text and background, and a ring around each two digits would cover the separators",
  },
];

function otherOutlinesIn(source: ts.SourceFile, taken: string[] = []): string[] {
  const styles = descendants(source).filter(
    (node) => ts.isCallExpression(node) && node.expression.getText() === "stylex.create",
  );
  return styles.flatMap(descendants).flatMap((node) => {
    if (!ts.isObjectLiteralExpression(node)) return [];
    const written = new Map(
      node.properties.flatMap((property): [string, ts.Expression][] => {
        if (!ts.isPropertyAssignment(property)) return [];
        const name = staticPropertyName(property);
        return name?.startsWith("outline") ? [[name, property.initializer]] : [];
      }),
    );
    if (written.size === 0 || isTheLineOfAField(written)) return [];
    if (isTheLineUnderAFocusSetting(written)) return [];
    const outlines = new Map(
      [...written].map(([name, value]) => [
        name,
        value.getText().replace(/\s+/g, "").replace(",}", "}"),
      ]),
    );
    const other = otherwiseOutlined.find(
      ({ file, property, value }) =>
        file === relativePath(source.fileName) && outlines.get(property) === value,
    );
    if (other) taken.push(other.value);
    const needed = other?.alone ? [] : Object.keys(focusRingDeclarations);
    const wrong = [...new Set([...needed, ...outlines.keys()])].filter(
      (name) =>
        name !== other?.property &&
        !(name === "outlineColor" && other?.color === outlines.get(name)) &&
        !focusRingDeclarations[name]?.includes(outlines.get(name) ?? ""),
    );
    if (wrong.length === 0) return [];
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    return [
      `${relativePath(source.fileName)}:${line}: ${wrong.join(", ")} is not the focus ring's. Write outlineColor: focusRing.color, outlineOffset: ${focusRingOffsets.join(" or ")}, outlineStyle: { default: "none", ":focus-visible": "solid" } and outlineWidth: focusRing.width, from packages/core/src/focus-ring.stylex.ts. A field that can have an error draws its error line and its focus ring as one outline, as packages/core/src/Input.tsx does, so it never shows two.`,
    ];
  });
}

const theRing = `outlineColor: focusRing.color, outlineOffset: focusRing.outside,
  outlineStyle: { default: "none", ":focus-visible": "solid" }, outlineWidth: focusRing.width`;

const theFieldLine = `outlineColor: {
    default: focusRing.color,
    "[data-with-error-styles]:user-invalid": tokens["--osechi-color-error"],
    "[data-with-error-styles][data-error]": tokens["--osechi-color-error"],
  }, outlineOffset: {
    default: focusRing.outside,
    "[data-with-error-styles]:user-invalid": focusRing.flush,
    "[data-with-error-styles][data-error]": focusRing.flush,
  }, outlineStyle: "solid", outlineWidth: {
    default: "0px",
    ":focus-visible": focusRing.width,
    "[data-with-error-styles]:user-invalid": { default: "0.0625rem", ":focus-visible": focusRing.width },
    "[data-with-error-styles][data-error]": { default: "0.0625rem", ":focus-visible": focusRing.width },
  }`;

const theDateFieldLine = `outlineColor: {
    default: "transparent",
    ":focus-visible:not(:user-invalid, [data-error])": focusRing.color,
    [\`\${focusedDatetime}:not(:user-invalid, [data-error])\`]: focusRing.color,
    ":user-invalid": tokens["--osechi-color-error"],
    "[data-error]": tokens["--osechi-color-error"],
    "[data-success]:not(:user-invalid)": \`var(--osechi-color-success, \${tokens["--osechi-color-teal-8"]})\`,
  }, outlineOffset: {
    default: focusRing.overTheLine,
    "@media (forced-colors: active)": focusRing.flush,
  }, outlineStyle: "solid", outlineWidth: {
    default: "0px",
    ":focus-visible": focusRing.width,
    [focusedDatetime]: focusRing.width,
    ":user-invalid": { default: "0.0625rem", ":focus-visible": focusRing.width, [focusedDatetime]: focusRing.width },
    ":is([data-error], [data-success])": { default: "0.0625rem", ":focus-visible": focusRing.width, [focusedDatetime]: focusRing.width },
  }`;

const theFrameLine = theDateFieldLine
  .replace(
    "[`${focusedDatetime}:not(:user-invalid, [data-error])`]: focusRing.color,",
    "$&\n    [`${fieldInside}:not(:user-invalid, [data-error])`]: focusRing.color,",
  )
  .replaceAll("[focusedDatetime]: focusRing.width", "$&, [fieldInside]: focusRing.width");

test.each([
  ["the line of a field", theFieldLine, 0],
  [
    "a field's line that is clear until the focus",
    theFieldLine.replace(
      "default: focusRing.color",
      'default: "transparent", ":focus-visible:not(:user-invalid, [data-error])": focusRing.color',
    ),
    0,
  ],
  [
    "a field's line that is clear on the focus too",
    theFieldLine.replace("default: focusRing.color", 'default: "transparent"'),
    1,
  ],
  [
    "a field's line that is missing where the browser finds the value invalid",
    theFieldLine.replace(
      '"[data-with-error-styles]:user-invalid": { default: "0.0625rem", ":focus-visible": focusRing.width },',
      "",
    ),
    1,
  ],
  [
    "a field's line that takes the ring's colour on every focus",
    theFieldLine.replace(
      "default: focusRing.color",
      'default: "transparent", ":focus-visible": focusRing.color',
    ),
    1,
  ],
  [
    "a field's line in the ring's colour with an error",
    theFieldLine.replace(
      '[data-error]": tokens["--osechi-color-error"]',
      '[data-error]": focusRing.color',
    ),
    1,
  ],
  [
    "a field's error line that the focus leaves thin",
    theFieldLine.replaceAll('"0.0625rem", ":focus-visible": focusRing.width', '"0.0625rem"'),
    1,
  ],
  [
    "a field's error line that stands off its box",
    theFieldLine.replaceAll("focusRing.flush", "focusRing.outside"),
    1,
  ],
  ["the line of a field that a date input keeps on every focus", theDateFieldLine, 0],
  [
    "a field's line that is clear on the keyboard's focus alone",
    theDateFieldLine.replace(
      '":focus-visible:not(:user-invalid, [data-error])": focusRing.color,',
      "",
    ),
    1,
  ],
  [
    "a field's line that is clear on the focus of a date input alone",
    theDateFieldLine.replace(
      "[`${focusedDatetime}:not(:user-invalid, [data-error])`]: focusRing.color,",
      "",
    ),
    1,
  ],
  ["the line of a field that holds smaller fields", theFrameLine, 0],
  [
    "a field's line that is clear on the focus of a smaller field in it",
    theFrameLine.replace(
      "[`${fieldInside}:not(:user-invalid, [data-error])`]: focusRing.color,",
      "",
    ),
    1,
  ],
  [
    "a field's one offset that stands off its box",
    theDateFieldLine.replace("focusRing.overTheLine", "focusRing.outside"),
    1,
  ],
  [
    "a field's success line that has a colour and no width",
    theDateFieldLine.replace(":is([data-error], [data-success])", "[data-error]"),
    1,
  ],
  [
    "the widths of a field's line for a ring at every focus",
    `outlineWidth: { default: "0px", ":focus": focusRing.width,
      "[data-error]": { default: "0.0625rem", ":focus": focusRing.width } }`,
    0,
  ],
  [
    "the widths of a field's line for no ring",
    'outlineWidth: { default: "0px", "[data-error]": "0.0625rem" }',
    0,
  ],
  [
    "a ring of its own width at every focus",
    'outlineWidth: { default: "0px", ":focus": "3px", "[data-error]": "0.0625rem" }',
    1,
  ],
  ["a thin ring at every focus", 'outlineWidth: { default: "0px", ":focus": "0.0625rem" }', 1],
  [
    "a thin ring at the keyboard's focus",
    'outlineWidth: { default: "0px", ":focus-visible": inlineControlLengths.border }',
    1,
  ],
  ["the whole ring", theRing, 0],
  [
    "a ring around a focused child, in a file that is not listed",
    theRing.replace(":focus-visible", ":has(> :focus-visible)"),
    1,
  ],
  ["a width of its own", theRing.replace("focusRing.width", '"0.125rem"'), 1],
  ["a colour of its own", theRing.replace("focusRing.color", 'primaryColors["6"]'), 1],
  ["no offset", theRing.replace("outlineOffset: focusRing.outside,", ""), 1],
  ["a ring on every focus", theRing.replace(":focus-visible", ":focus"), 1],
  ["the outline shorthand", 'outline: "none"', 1],
  [
    "a ring on every focus of a date or time input too",
    theRing.replace('"none",', '"none", [focusedDatetime]: "solid",'),
    0,
  ],
])("a style with %s is judged as the focus ring rule says", (_, declarations, problems) => {
  const source = parseText(`stylex.create({ root: { ${declarations} } });`, ".tsx");

  expect(otherOutlinesIn(source)).toHaveLength(problems);
});

const themeRingFile = "packages/core/src/interaction-classes.ts";

test(
  "every outline of the library, but for the theme's changes to it, is the one focus ring",
  { tags: ["rule:focus-ring-values-once"] },
  () => {
    const styled = librarySourceFiles
      .filter((file) => relativePath(file) !== themeRingFile)
      .map((file) => parse(file));

    expect(styled.some((source) => source.text.includes("focusRing.color"))).toBe(true);
    expect(styled.flatMap((source) => otherOutlinesIn(source))).toEqual([]);
    for (const { file, value, reason } of otherwiseOutlined) {
      const taken: string[] = [];
      otherOutlinesIn(parse(join(repositoryRoot, file)), taken);
      expect(
        taken.filter((each) => each === value),
        `${file} is listed because ${reason}, so it writes ${value} once`,
      ).toEqual([value]);
    }
  },
);

const functionSpecs = join(repositoryRoot, "packages/core/spec");
const sharedSpec = "packages/core/spec/shared.ts";

function stylePropRowsIn(source: ts.SourceFile, names: readonly string[]): string[] {
  return descendants(source).flatMap((node) => {
    if (!ts.isArrayLiteralExpression(node)) return [];
    const props = node.elements.flatMap((row) => {
      if (!ts.isArrayLiteralExpression(row) || row.elements.length < 4) return [];
      const [prop] = row.elements;
      return ts.isStringLiteralLikeNode(prop) && names.includes(prop.text) ? [prop.text] : [];
    });
    if (props.length < 2) return [];
    const line = source.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    return [
      `${relativePath(source.fileName)}:${line}: this table gives the value and the property of the style props ${props.join(", ")}. Call stylePropEntries of ${sharedSpec} instead of writing its table again.`,
    ];
  });
}

test(
  "no function spec but the shared one holds a table of style props with their values and properties",
  { tags: ["rule:style-prop-spec-table-once"] },
  () => {
    const files = globSync("*.ts", { cwd: functionSpecs })
      .map((name) => join(functionSpecs, name))
      .filter((file) => relativePath(file) !== sharedSpec);

    expect(files.length).toBeGreaterThan(0);
    expect(stylePropRowsIn(parse(join(repositoryRoot, sharedSpec)), stylePropKeys)).not.toEqual([]);
    expect(files.flatMap((file) => stylePropRowsIn(parse(file), stylePropKeys))).toEqual([]);
  },
);

function libraryNamespaces(source: ts.SourceFile): string[] {
  return source.statements.flatMap((statement) => {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      !libraryEntry.test(statement.moduleSpecifier.text)
    ) {
      return [];
    }
    const bindings = statement.importClause?.namedBindings;
    return bindings && ts.isNamespaceImport(bindings) ? [bindings.name.text] : [];
  });
}

function importsTheExportsOfEveryLibrary(source: ts.SourceFile, name: string): boolean {
  return source.statements.some((statement) => {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier) ||
      !exportsOfEveryLibrary.test(statement.moduleSpecifier.text)
    ) {
      return false;
    }
    const bindings = statement.importClause?.namedBindings;
    return (
      bindings !== undefined &&
      ts.isNamedImports(bindings) &&
      bindings.elements.some((element) => element.name.text === name)
    );
  });
}

function keysOfTheLibrary(type: ts.TypeNode, source: ts.SourceFile): boolean {
  if (
    ts.isTypeOperatorNode(type) &&
    type.operator === ts.SyntaxKind.KeyOfKeyword &&
    ts.isTypeQueryNode(type.type)
  ) {
    return libraryNamespaces(source).includes(type.type.exprName.getText());
  }
  if (
    ts.isTypeOperatorNode(type) &&
    type.operator === ts.SyntaxKind.KeyOfKeyword &&
    ts.isTypeReferenceNode(type.type)
  ) {
    return importsTheExportsOfEveryLibrary(source, type.type.typeName.getText());
  }
  if (!ts.isTypeReferenceNode(type)) return false;
  const alias = source.statements.find(
    (statement): statement is ts.TypeAliasDeclaration =>
      ts.isTypeAliasDeclaration(statement) && statement.name.text === type.typeName.getText(),
  );
  return alias !== undefined && keysOfTheLibrary(alias.type, source);
}

function mayLeaveComponentsOut(source: ts.SourceFile): boolean {
  return collectedTableFolders.includes(dirname(relative(repositoryRoot, source.fileName)));
}

function mappedOverTheLibrary(literal: ts.ObjectLiteralExpression, source: ts.SourceFile): boolean {
  const holder = literal.parent;
  const type =
    ts.isVariableDeclaration(holder) || ts.isSatisfiesExpression(holder) ? holder.type : undefined;
  if (type === undefined || !ts.isMappedTypeNode(type)) return false;
  const optional =
    type.questionToken !== undefined && type.questionToken.kind !== ts.SyntaxKind.MinusToken;
  const constraint = type.typeParameter.constraint;
  return (
    constraint !== undefined &&
    keysOfTheLibrary(constraint, source) &&
    (!optional || mayLeaveComponentsOut(source))
  );
}

function componentListsIn(
  source: ts.SourceFile,
  names: string[],
): { line: number; listed: string[]; kind: string }[] {
  return descendants(source).flatMap((node) => {
    const listed = ts.isArrayLiteralExpression(node)
      ? node.elements.flatMap((item) => (ts.isStringLiteralLikeNode(item) ? [item.text] : []))
      : ts.isObjectLiteralExpression(node) && !mappedOverTheLibrary(node, source)
        ? node.properties.flatMap((property) => staticPropertyName(property) ?? [])
        : [];
    if (listed.length === 0 || listed.some((text) => !names.includes(text))) return [];
    return [
      {
        line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
        listed,
        kind: ts.isArrayLiteralExpression(node) ? "array" : "object",
      },
    ];
  });
}

test(
  "no array or object in a test file lists the components by hand, unless the object is typed as a mapped type over the keys of the library's exports, optional only in a module the fixtures or the shown defaults collect",
  { tags: ["rule:check-covers-component-reads"] },
  () => {
    const names = components.map(({ name }) => name);
    const testFiles = scriptFiles.filter((file) => file.split("/").includes(testDirectory));
    const sources = parseAll(testFiles.map((file) => join(repositoryRoot, file)));
    const violations = testFiles.flatMap((file, index) =>
      componentListsIn(sources[index], names).map(
        ({ line, listed, kind }) =>
          `${file}:${line}: this ${kind} lists the components ${listed.join(", ")} by hand. Read the components from the build with builtComponents in ${builtLibraryFile}, and write a per-component table as a mapped type over the library's exports that no ? makes optional, as fixtures does in ${fixturesFile}, so a flag in it says what sets the ones a test picks out apart.`,
      ),
    );

    expect(names.length).toBeGreaterThan(0);
    expect(testFiles.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  },
);

test(
  "a type that shares the name of the constant beside it is an export of its own, so a Component.variables.ts that holds one exports more than its constant",
  { tags: ["rule:component-variables-sit-beside"] },
  () => {
    const source = parseText(
      `export const Button = defineVariables("Button", {});\nexport type Button = typeof Button;`,
      ".ts",
    );
    const { types, others } = exportsOf(source);

    expect(types).toContain("Button");
    expect(others).toContain("Button");
  },
);

test(
  "each Component.variables.ts sits beside its Component.tsx, imports at run time only the variables module, and exports one constant, the variables that defineVariables gives for that component",
  { tags: ["rule:component-variables-sit-beside"] },
  () => {
    const variablesFiles = libraries.flatMap(({ source }) =>
      readdirSync(source)
        .filter((entry) => VARIABLES_MODULE.test(entry))
        .map((entry) => join(source, entry)),
    );
    const violations = variablesFiles.flatMap((file) => {
      const name = basename(file, ".variables.ts");
      const source = typedSource(file);
      const { functions, types, others } = exportsOf(source);
      const runTimeImports = source.statements.filter((statement) => {
        const specifier = moduleSpecifierOf(statement);
        return (
          ts.isImportDeclaration(statement) &&
          !isTypeOnlyImport(statement.importClause) &&
          (!specifier ||
            !ts.isStringLiteralLikeNode(specifier) ||
            (specifier.text !== authoringEntry &&
              fileNamedBy(file, specifier.text) !== join(repositoryRoot, variablesFile)))
        );
      });
      const defined = source.statements.flatMap((statement) =>
        ts.isVariableStatement(statement)
          ? statement.declarationList.declarations.map(definedVariablesOf)
          : [],
      );
      return [
        ...(components.some((component) => component.file === join(dirname(file), `${name}.tsx`))
          ? []
          : [`name it for a component beside it, as ${name}.tsx is no component`]),
        ...(defined.length === 1 &&
        defined[0] === name &&
        functions.length + types.length + others.length === 1
          ? []
          : [
              `export one constant, \`${variablesDefiner}("${name}", { ... })\` from ${variablesFile}, and nothing else`,
            ]),
        ...runTimeImports.map(
          (statement) =>
            `import only ${variablesFile}, or ${authoringEntry} outside the core, at run time, so build.ts loads this module in plain Node: ${firstLine(statement)}`,
        ),
      ].map((problem) => `${relativePath(file)}: ${problem}.`);
    });

    expect(variablesFiles.length).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  },
);

function buildScriptsThatWrite(directory: string, specifier: string): string[] {
  return readdirSync(directory)
    .filter((entry) => entry.endsWith(".ts"))
    .filter((entry) => readFileSync(join(directory, entry), "utf8").includes(specifier))
    .sort();
}

test(
  "the StyleX specifier the component library's build scripts hold is written once, in stylex-module.ts",
  { tags: ["rule:stylex-module-written-once"] },
  async () => {
    expect(buildScriptsThatWrite(join(repositoryRoot, "packages/core"), STYLEX_MODULE)).toEqual([
      "stylex-module.ts",
    ]);
    await inTemporaryTree(
      {
        "build-declarations.ts": `const STYLEX_MODULE = ${JSON.stringify(STYLEX_MODULE)};\n`,
        "build-pipeline.ts": `const STYLEX_MODULE = ${JSON.stringify(STYLEX_MODULE)};\n`,
      },
      (root) => {
        expect(buildScriptsThatWrite(root, STYLEX_MODULE)).toEqual([
          "build-declarations.ts",
          "build-pipeline.ts",
        ]);
      },
    );
  },
);

import {
  declarationsOfSymbol,
  descendants,
  fileOf,
  isFileOfPackage,
  isPackageFile,
  moduleSpecifierOf,
  type Program,
  ts,
} from "#/scripts/syntax.ts";

function sourceOf(program: Program, file: string): ts.SourceFile {
  const source = program.sourceFile(file);
  if (!source) throw new Error(`${file}: TypeScript opened no source for this file.`);
  return source;
}

function filesImportedBy(program: Program, source: ts.SourceFile): string[] {
  const specifiers = descendants(source)
    .map(moduleSpecifierOf)
    .filter((specifier) => specifier !== undefined);
  if (specifiers.length === 0) return [];
  return program.checker.getSymbolAtLocation(specifiers).flatMap(declarationsOfSymbol).map(fileOf);
}

function givesTypesPastItsImporters(source: ts.SourceFile): boolean {
  return (
    source.externalModuleIndicator === undefined ||
    descendants(source).some(
      (node) => ts.isModuleDeclaration(node) || ts.isNamespaceExportDeclaration(node),
    )
  );
}

function importsOfEach(
  program: Program,
  files: readonly string[],
): ReadonlyMap<string, readonly string[]> {
  const imports = new Map<string, readonly string[]>();
  const read = new Set(files);
  for (const file of read) {
    const imported = filesImportedBy(program, sourceOf(program, file));
    imports.set(file, imported);
    for (const next of imported) if (!isPackageFile(next)) read.add(next);
  }
  return imports;
}

export function filesReachingPackage(
  program: Program,
  files: readonly string[],
  packageName: string,
): ReadonlySet<string> {
  const imports = importsOfEach(program, files);
  const importers = Map.groupBy(
    [...imports].flatMap(([file, imported]) => imported.map((to) => ({ file, to }))),
    ({ to }) => to,
  );
  const reaching = new Set(
    [...imports.keys()].filter(
      (file) =>
        sourceOf(program, file).text.includes(packageName) ||
        imports.get(file)?.some((to) => isFileOfPackage(to, [packageName])),
    ),
  );
  for (const file of reaching) {
    for (const importer of importers.get(file) ?? []) reaching.add(importer.file);
  }
  const everyFileReaches = [...reaching].some((file) =>
    givesTypesPastItsImporters(sourceOf(program, file)),
  );
  return everyFileReaches ? new Set(imports.keys()) : reaching;
}

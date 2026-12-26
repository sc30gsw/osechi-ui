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

export function filesReachingPackage(
  program: Program,
  files: readonly string[],
  packageName: string,
): ReadonlySet<string> {
  const importers = new Map<string, string[]>();
  const reaching = new Set<string>();
  const read = new Set(files);
  for (const file of read) {
    const source = sourceOf(program, file);
    if (source.text.includes(packageName)) reaching.add(file);
    for (const imported of filesImportedBy(program, source)) {
      if (isFileOfPackage(imported, [packageName])) reaching.add(file);
      if (isPackageFile(imported)) continue;
      read.add(imported);
      const known = importers.get(imported);
      if (known) known.push(file);
      else importers.set(imported, [file]);
    }
  }
  for (const file of reaching) {
    for (const importer of importers.get(file) ?? []) reaching.add(importer);
  }
  const everyFileReaches = [...reaching].some((file) =>
    givesTypesPastItsImporters(sourceOf(program, file)),
  );
  return everyFileReaches ? read : reaching;
}

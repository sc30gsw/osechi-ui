import {
  descendants,
  declarationsOfSymbol,
  fileOf,
  isPackageFile,
  moduleSpecifierOf,
  type Program,
  type ts,
} from "#/scripts/syntax.ts";

const givesEveryFileATypeItDeclares = /\bdeclare\s+global\b/;

function filesImportedBy(program: Program, source: ts.SourceFile): string[] {
  const specifiers = descendants(source)
    .map(moduleSpecifierOf)
    .filter((specifier) => specifier !== undefined);
  if (specifiers.length === 0) return [];
  return program.checker
    .getSymbolAtLocation(specifiers)
    .flatMap(declarationsOfSymbol)
    .map(fileOf)
    .filter((file) => !isPackageFile(file));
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
    const source = program.sourceFile(file);
    if (!source) throw new Error(`${file}: TypeScript opened no source for this file.`);
    if (source.text.includes(packageName)) reaching.add(file);
    for (const imported of filesImportedBy(program, source)) {
      importers.set(imported, [...(importers.get(imported) ?? []), file]);
      read.add(imported);
    }
  }
  for (const file of reaching) {
    for (const importer of importers.get(file) ?? []) reaching.add(importer);
  }
  const typesReachEveryFile = [...reaching].some((file) =>
    givesEveryFileATypeItDeclares.test(program.sourceFile(file)?.text ?? ""),
  );
  return typesReachEveryFile ? read : reaching;
}

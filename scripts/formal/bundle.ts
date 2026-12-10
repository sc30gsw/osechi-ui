import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { fileNamedBy } from "#/scripts/subpath.ts";
import { isExported, parseText, ts } from "#/scripts/syntax.ts";

type Module = { file: string; text: string; names: string[] };

const leadingExport = /^((?:\s|\/\*[\s\S]*?\*\/|\/\/[^\n]*\n)*)export\s+/;

function declaredNames(statement: ts.Statement): string[] {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.map(({ name }) => name.getText());
  }
  const { name } = statement as { name?: ts.Node };
  return name === undefined ? [] : [name.getText()];
}

function importedFile(file: string, statement: ts.ImportDeclaration, specifier: string): string {
  const bindings = statement.importClause?.namedBindings;
  if (bindings !== undefined && !ts.isNamedImports(bindings)) {
    throw new Error(
      `${file}: import names from ${specifier}, not a namespace, so the model can be checked as one module.`,
    );
  }
  const renamed = (bindings?.elements ?? []).find((element) => element.propertyName !== undefined);
  if (renamed !== undefined || statement.importClause?.name !== undefined) {
    throw new Error(
      `${file}: import ${renamed?.getText() ?? statement.importClause?.name?.getText()} under its own name, so the model can be checked as one module.`,
    );
  }
  const target = fileNamedBy(join(repositoryRoot, file), specifier);
  if (target === undefined) {
    throw new Error(
      `${file}: ${specifier} names no file of the repository, so the model cannot take it in.`,
    );
  }
  return relative(repositoryRoot, target);
}

function keptText(file: string, statement: ts.Statement, whole: string, isEntry: boolean): string {
  if (isEntry) return whole;
  if (ts.isExportDeclaration(statement) || ts.isExportAssignment(statement)) {
    throw new Error(
      `${file}: ${statement.getText()} re-exports, so the model cannot take the module in; export each declaration where it is made.`,
    );
  }
  return isExported(statement) ? whole.replace(leadingExport, "$1") : whole;
}

function moduleOf(
  file: string,
  text: string,
  isEntry: boolean,
): { module: Module; imports: string[] } {
  const source = parseText(text, ".ts");
  const imports: string[] = [];
  const kept: string[] = [];
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
      imports.push(importedFile(file, statement, statement.moduleSpecifier.text));
      continue;
    }
    kept.push(keptText(file, statement, text.slice(statement.pos, statement.end), isEntry));
  }
  return {
    module: { file, text: kept.join(""), names: source.statements.flatMap(declaredNames) },
    imports,
  };
}

export function bundledModel(model: string, source?: string): string {
  const taken: Module[] = [];
  const visiting = new Set<string>();
  const take = (file: string, text: string, isEntry: boolean) => {
    visiting.add(file);
    const { module, imports } = moduleOf(file, text, isEntry);
    for (const imported of imports) {
      if (visiting.has(imported) || taken.some((done) => done.file === imported)) continue;
      take(imported, readFileSync(join(repositoryRoot, imported), "utf8"), false);
    }
    taken.push(module);
  };
  take(model, source ?? readFileSync(join(repositoryRoot, model), "utf8"), true);
  const declaredBy = new Map<string, string>();
  for (const { file, names } of taken) {
    for (const name of names) {
      const other = declaredBy.get(name);
      if (other !== undefined) {
        throw new Error(
          `${other} and ${file} both declare ${name}, so the model cannot be checked as one module; rename one.`,
        );
      }
      declaredBy.set(name, file);
    }
  }
  return taken.map(({ text }) => text.trim()).join("\n\n") + "\n";
}

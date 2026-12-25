import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileNamedBy } from "#/scripts/subpath.ts";

const moduleSpecifier = /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(["'])([^"']+)\1/g;
const fileLiteral = /(["'`])([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)\1/g;

const modelExtension = ".tla";
const modelFiles = new Set([modelExtension, ".cfg"]);

interface Options {
  readonly onMissing?: (file: string) => void;
  readonly literalsFrom?: string;
  readonly atRunTime?: boolean;
}

const typeOnly = /\b(?:import|export)\s+type\s+[\w*{][^"';]*?\sfrom\s*["'][^"']+["']/g;

export function withoutTypeImports(source: string): string {
  return source.replace(typeOnly, "");
}

export function filesNamedBy(file: string, source: string, root: string): string[] {
  const named: string[] = [];
  for (const [, , literal] of source.matchAll(fileLiteral)) {
    const target = [join(root, literal), resolve(dirname(file), literal)].find(isFile);
    if (target === undefined) continue;
    named.push(target);
    if (extname(target) === modelExtension) {
      for (const sibling of readdirSync(dirname(target))) {
        if (modelFiles.has(extname(sibling))) named.push(join(dirname(target), sibling));
      }
    }
  }
  return named;
}

function isFile(file: string): boolean {
  return existsSync(file) && statSync(file).isFile();
}

export function importClosure(entries: readonly string[], options: Options = {}): string[] {
  const { onMissing = () => {}, literalsFrom, atRunTime = false } = options;
  const seen = new Map<string, boolean>();
  const visit = (file: string, byLiteral: boolean): void => {
    const known = seen.get(file);
    if (known === false || (known === true && byLiteral)) return;
    if (!existsSync(file)) {
      onMissing(file);
      return;
    }
    seen.set(file, byLiteral);
    if (!statSync(file).isFile()) return;
    const text = readFileSync(file, "utf8");
    const source = atRunTime ? withoutTypeImports(text) : text;
    for (const [, , specifier] of source.matchAll(moduleSpecifier)) {
      const target = fileNamedBy(file, specifier);
      if (target !== undefined) visit(target, byLiteral);
    }
    if (literalsFrom === undefined || byLiteral) return;
    for (const target of filesNamedBy(file, source, literalsFrom)) visit(target, true);
  };
  for (const entry of entries) visit(entry, false);
  return [...seen.keys()].sort();
}

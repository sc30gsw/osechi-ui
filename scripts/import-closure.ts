import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileNamedBy } from "#/scripts/subpath.ts";

const moduleSpecifier = /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(["'])([^"']+)\1/g;
const fileLiteral = /(["'`])([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)\1/g;

interface Options {
  readonly onMissing?: (file: string) => void;
  readonly literalsFrom?: string;
}

export function importClosure(entries: readonly string[], options: Options = {}): string[] {
  const { onMissing = () => {}, literalsFrom } = options;
  const seen = new Set<string>();
  const isFile = (file: string): boolean => existsSync(file) && statSync(file).isFile();
  const visit = (file: string, byLiteral: boolean): void => {
    if (seen.has(file)) return;
    if (!existsSync(file)) {
      onMissing(file);
      return;
    }
    seen.add(file);
    if (!statSync(file).isFile()) return;
    const source = readFileSync(file, "utf8");
    for (const [, , specifier] of source.matchAll(moduleSpecifier)) {
      const target = fileNamedBy(file, specifier);
      if (target !== undefined) visit(target, byLiteral);
    }
    if (literalsFrom === undefined || byLiteral) return;
    for (const [, , literal] of source.matchAll(fileLiteral)) {
      const named = [join(literalsFrom, literal), resolve(dirname(file), literal)].find(isFile);
      if (named !== undefined) visit(named, true);
    }
  };
  for (const entry of entries) visit(entry, false);
  return [...seen].sort();
}

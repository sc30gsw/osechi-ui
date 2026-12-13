import { existsSync, readFileSync, statSync } from "node:fs";
import { fileNamedBy } from "#/scripts/subpath.ts";

const moduleSpecifier = /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(["'])([^"']+)\1/g;

export function importClosure(
  entries: readonly string[],
  onMissing: (file: string) => void = () => {},
): string[] {
  const seen = new Set<string>();
  const visit = (file: string): void => {
    if (seen.has(file)) return;
    if (!existsSync(file)) {
      onMissing(file);
      return;
    }
    seen.add(file);
    if (!statSync(file).isFile()) return;
    for (const [, , specifier] of readFileSync(file, "utf8").matchAll(moduleSpecifier)) {
      const target = fileNamedBy(file, specifier);
      if (target !== undefined) visit(target);
    }
  };
  for (const entry of entries) visit(entry);
  return [...seen].sort();
}

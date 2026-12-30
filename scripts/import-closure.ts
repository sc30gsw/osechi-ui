import { existsSync, globSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, matchesGlob, resolve } from "node:path";
import { fileNamedBy } from "#/scripts/subpath.ts";

const moduleSpecifier = /(?:\bimport\s*\(\s*|\bfrom\s*|\bimport\s+)(["'])([^"']+)\1/g;
const bundlerGlob = /\bimport\.meta\.glob(?:<[^;()]*>)?\(\s*(["'])([^"']+)\1/g;
const folderFromTheRoot =
  /\bglobSync\(\s*(["'])([^"'$*]+\/\*\.\w+)\1\s*,\s*\{\s*cwd:\s*repositoryRoot\b/g;
const builtOutput = "/dist/";
const fileLiteral = /(["'`])([^"'`\s${}\\]+\.[A-Za-z][A-Za-z0-9]*)\1/g;

const modelExtension = ".tla";
const modelFiles = new Set([modelExtension, ".cfg"]);

interface Options {
  readonly onMissing?: (file: string) => void;
  readonly literalsFrom?: string;
  readonly atRunTime?: boolean;
  readonly changed?: readonly string[];
  readonly leavesOut?: (file: string) => boolean;
}

const typeOnly = /\b(?:import|export)\s+type\s+[\w*{][^"';]*?\sfrom\s*["'][^"']+["']/g;

export function withoutTypeImports(source: string): string {
  return source.replace(typeOnly, "");
}

export function globsIn(source: string): string[] {
  return [...source.matchAll(bundlerGlob)]
    .map(([, , pattern = ""]) => pattern)
    .filter((pattern) => !pattern.includes(builtOutput));
}

function filesMatching(pattern: string, changed: readonly string[]): string[] {
  return [...globSync(pattern), ...changed.filter((path) => matchesGlob(path, pattern))];
}

function patternsIn(file: string, source: string, root: string | undefined): string[] {
  const besideIt = globsIn(source).map((pattern) => join(dirname(file), pattern));
  if (root === undefined) return besideIt;
  const fromTheRoot = [...source.matchAll(folderFromTheRoot)].map(([, , pattern = ""]) =>
    join(root, pattern),
  );
  return [...besideIt, ...fromTheRoot];
}

function filesNamedBy(file: string, source: string, root: string): string[] {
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

function modulesNamedBy(file: string, source: string): string[] {
  return [...source.matchAll(moduleSpecifier)].flatMap(
    ([, , specifier]) => fileNamedBy(file, specifier) ?? [],
  );
}

export function importClosure(entries: readonly string[], options: Options = {}): string[] {
  const {
    onMissing = () => {},
    literalsFrom,
    atRunTime = false,
    changed = [],
    leavesOut = () => false,
  } = options;
  const globbedBy = (file: string, source: string): string[] =>
    patternsIn(file, source, literalsFrom)
      .flatMap((pattern) => filesMatching(pattern, changed))
      .filter((target) => !leavesOut(target));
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
    for (const target of modulesNamedBy(file, source)) visit(target, byLiteral);
    for (const target of globbedBy(file, source)) {
      if (existsSync(target)) visit(target, byLiteral);
      else seen.set(target, byLiteral);
    }
    if (literalsFrom === undefined || byLiteral) return;
    for (const target of filesNamedBy(file, source, literalsFrom)) visit(target, true);
  };
  for (const entry of entries) visit(entry, false);
  return [...seen.keys()].sort();
}

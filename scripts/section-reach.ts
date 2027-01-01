import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { directoriesBuiltInto, everyRunReads, workspaceAt } from "#/scripts/apps-reached.ts";
import { gitRun } from "#/scripts/git.ts";
import { closuresWith, onceFor, withoutTypeImports } from "#/scripts/import-closure.ts";
import { type ExportTarget, type Manifest, scriptFilesIn } from "#/scripts/repository.ts";
import { fileNamedBy, insideOf, posix } from "#/scripts/subpath.ts";

const importStatement =
  /\b(?:import|export)\s+(?:type\s+)?([\w*{][^"';]*?)\s+from\s*["']([^"']+)["']/g;
const wholeImport = /\bimport\s*\(\s*["']([^"']+)["']|\bimport\s+["']([^"']+)["']/g;
const namedReexport = /export\s+(?:type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)";/g;
const onlySections = /\bshowsOnly\(([^)]*)\)/;
const pageInjected = /\binject\(\s*"playgroundUrl"\s*\)/g;
const injectedSections = /\burlOfSections\(\s*inject\(\s*"playgroundUrl"\s*\)\s*,([^)]*)\)/g;
export const runsThePlayground = /\bcwd: "apps\/playground"/;
const startsTheServer = /\bstartServer\(/;
const quoted = /"([^"]+)"/g;
const builtFile = /["'`]([\w.-]+)\.js["'`]/g;
const sourceExtensions = [".ts", ".tsx"];
const notBuilt = /^(?:spec|tests)\/|\.md$/;

type Imported = { readonly specifier: string; readonly names: readonly string[] | "all" };
type Package = { readonly directory: string; readonly manifest: Manifest };

type Named = { readonly name: string; readonly as: string };

function namesIn(clause: string): Named[] {
  return clause
    .split(",")
    .map((each) => each.trim().replace(/^type\s+/, ""))
    .filter((each) => each !== "")
    .map((each) => {
      const [name = each, as = name] = each.split(/\s+as\s+/);
      return { name, as };
    });
}

function importsOf(source: string): Imported[] {
  const named = [...source.matchAll(importStatement)].map(
    ([, clause = "", specifier = ""]): Imported => ({
      specifier,
      names: /^\{[^}]*\}$/.test(clause)
        ? namesIn(clause.slice(1, -1)).map(({ name }) => name)
        : "all",
    }),
  );
  const whole = [...source.matchAll(wholeImport)].map(([, called, bare]): Imported => ({
    specifier: called ?? bare ?? "",
    names: "all",
  }));
  return [...named, ...whole];
}

type Entry = {
  readonly statements: ReadonlySet<string>;
  readonly exported: readonly string[];
  readonly moduleOf: ReadonlyMap<string, string>;
  readonly onlyReexports: boolean;
};

function entryIn(source: string): Entry {
  const matches = [...source.matchAll(namedReexport)];
  const reexports = matches.flatMap(([, clause = "", from = ""]) =>
    namesIn(clause).map(({ as }) => [as, from] as const),
  );
  return {
    statements: new Set(matches.map(([statement]) => statement)),
    exported: reexports.map(([as]) => as),
    moduleOf: new Map(reexports),
    onlyReexports: source.replace(namedReexport, "").trim() === "",
  };
}

function onlyAddsExports(before: Entry, after: Entry): boolean {
  return (
    before.onlyReexports &&
    after.onlyReexports &&
    before.statements.isSubsetOf(after.statements) &&
    after.moduleOf.size === after.exported.length
  );
}

export function onlyGainsExports(projectRoot: string, base: string, file: string): boolean {
  const before = gitRun(["show", `${base}:${file}`], { cwd: projectRoot });
  const after = join(projectRoot, file);
  return (
    before.status === 0 &&
    existsSync(after) &&
    onlyAddsExports(entryIn(before.stdout), entryIn(read(after)))
  );
}

function read(file: string): string {
  return readFileSync(file, "utf8");
}

export function opensThePage(text: string): boolean {
  return text.search(pageInjected) !== -1 || startsTheServer.test(text);
}

function sectionsNamedIn(text: string): string | undefined {
  if (startsTheServer.test(text) || runsThePlayground.test(text)) return undefined;
  const injected = [...text.matchAll(injectedSections)].map(([, names = ""]) => names);
  return injected.length > 0 && injected.length === [...text.matchAll(pageInjected)].length
    ? injected.join(",")
    : onlySections.exec(text)?.[1];
}

function sourceIn(target: ExportTarget | undefined): string | undefined {
  if (typeof target === "string") return target.startsWith("./src/") ? target : undefined;
  return Object.values(target ?? {})
    .map(sourceIn)
    .find((source) => source !== undefined);
}

function sourceBehind({ name, exports }: Manifest, specifier: string): string | undefined {
  if (name === undefined || specifier === name) return undefined;
  if (typeof exports !== "object" || exports === null || Array.isArray(exports)) return undefined;
  return sourceIn(exports[`.${specifier.slice(name.length)}`]);
}

export type TestReach = {
  readonly reachingEveryTest: (changed: readonly string[]) => string | undefined;
  readonly reaches: (testFile: string, changed: readonly string[]) => boolean;
};

export function sectionReachOf({
  projectRoot,
  configFile,
  app,
  sections,
  base,
  changed,
}: {
  readonly projectRoot: string;
  readonly configFile: string;
  readonly app: string;
  readonly sections: string;
  readonly base: string;
  readonly changed: readonly string[];
}): TestReach {
  const workspace = workspaceAt(projectRoot);
  const directories = [...directoriesBuiltInto(workspace, [app])];
  const packages = directories.flatMap((directory): Package[] => {
    const manifest = workspace.get(directory);
    return directory === app || manifest === undefined ? [] : [{ directory, manifest }];
  });
  const entryOf = ({ directory }: Pick<Package, "directory">) =>
    join(projectRoot, directory, "src/index.ts");
  const sourcesIn = (directory: string) =>
    scriptFilesIn(join(projectRoot, directory)).map((file) => join(projectRoot, directory, file));

  const modulesOf = ({ specifier, names }: Imported): string[] => {
    const owner = packages.find(
      ({ manifest }) => specifier === manifest.name || specifier.startsWith(`${manifest.name}/`),
    );
    if (owner === undefined || specifier.endsWith(".css")) return [];
    const entry = entryOf(owner);
    const behind = sourceBehind(owner.manifest, specifier);
    if (behind !== undefined) return [join(projectRoot, owner.directory, behind)];
    if (specifier !== owner.manifest.name || names === "all" || !existsSync(entry))
      return sourcesIn(join(owner.directory, "src"));
    const { moduleOf } = entryIn(read(entry));
    return names.flatMap((name) => {
      const from = moduleOf.get(name);
      const module = from === undefined ? undefined : fileNamedBy(entry, from);
      return module === undefined ? sourcesIn(join(owner.directory, "src")) : [module];
    });
  };

  const importedAtRunTime = onceFor((file): readonly string[] =>
    sourceExtensions.includes(extname(file)) && existsSync(file)
      ? importsOf(withoutTypeImports(read(file))).flatMap(modulesOf)
      : [],
  );

  const closuresLeavingOut = (leavesOut: (file: string) => boolean) => {
    const closureIn = closuresWith({
      atRunTime: true,
      changed: changed.map((file) => join(projectRoot, file)),
      literalsFrom: projectRoot,
      leavesOut,
    });
    return (entries: readonly string[]): ReadonlySet<string> => {
      const reached = new Set<string>();
      let next = [...entries];
      while (next.length > 0) {
        const found = closureIn(next).filter((file) => !reached.has(file));
        for (const file of found) reached.add(file);
        next = found.flatMap(importedAtRunTime).filter((file) => !reached.has(file));
      }
      return new Set([...reached].map((file) => posix(relative(projectRoot, file))));
    };
  };
  const closureOf = closuresLeavingOut(() => false);

  const sectionFiles = sourcesIn(sections).filter((file) => file.endsWith("Section.tsx"));
  const frame = sourcesIn(app).filter((file) => {
    const path = posix(relative(join(projectRoot, app), file));
    return !path.startsWith("tests/") && !insideOf(join(projectRoot, sections), file);
  });
  const builds = packages.flatMap(({ directory }) => {
    const root = join(projectRoot, directory);
    const scripts = sourcesIn(directory).filter((file) => dirname(file) === root);
    const builtByName = scripts
      .flatMap((file) => [...read(file).matchAll(builtFile)])
      .flatMap(([, name = ""]) =>
        sourceExtensions.map((extension) => join(root, "src", `${name}${extension}`)),
      )
      .filter((file) => existsSync(file) && file !== entryOf({ directory }));
    return [...scripts, ...builtByName];
  });
  const everyTestReads = new Set([
    ...everyRunReads,
    ...closuresLeavingOut((file) => sectionFiles.includes(file))([
      join(projectRoot, configFile),
      ...frame,
      ...builds,
    ]),
  ]);

  const reachesEveryTest = (file: string): boolean => {
    if (everyTestReads.has(file)) return true;
    const styles = extname(file) === ".css" && directories.some((each) => insideOf(each, file));
    if (styles) return true;
    if (insideOf(app, file)) {
      const deleted = !existsSync(join(projectRoot, file));
      return insideOf(sections, file) ? deleted : !insideOf(join(app, "tests"), file);
    }
    const owner = packages.find(({ directory }) => insideOf(directory, file));
    if (owner === undefined) return false;
    const path = posix(relative(owner.directory, file));
    if (path.startsWith("src/") && !existsSync(join(projectRoot, file))) return true;
    if (path === "src/index.ts") return !onlyGainsExports(projectRoot, base, file);
    return !path.startsWith("src/") && !notBuilt.test(path);
  };

  const sectionsOf = (file: string): readonly string[] | undefined => {
    const call = sectionsNamedIn(read(file));
    if (call === undefined || call.replace(quoted, "").replace(/[\s,]/g, "") !== "")
      return undefined;
    const named = [...call.matchAll(quoted)].map(([, path = ""]) => resolve(dirname(file), path));
    return named.length > 0 && named.every((path) => existsSync(path)) ? named : undefined;
  };

  const everySection = closureOf(sectionFiles);
  const reads = new Map<string, readonly ReadonlySet<string>[]>();
  const readBy = (file: string): readonly ReadonlySet<string>[] => {
    const known = reads.get(file);
    if (known !== undefined) return known;
    const path = join(projectRoot, file);
    const shown = sectionsOf(path);
    const own = closureOf([path]);
    const closures = [own, shown === undefined ? everySection : closureOf(shown)];
    reads.set(file, closures);
    return closures;
  };

  const onTheWholePage = (path: string): boolean =>
    insideOf(sections, path) ||
    packages.some(({ directory }) => insideOf(`${directory}/src`, path));

  return {
    reachingEveryTest: (changed) => changed.find(reachesEveryTest),
    reaches: (file, changed) =>
      changed.some(
        (path) =>
          readBy(file).some((closure) => closure.has(path)) ||
          (onTheWholePage(path) && sectionsOf(join(projectRoot, file)) === undefined),
      ),
  };
}

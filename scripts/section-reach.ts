import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { directoriesBuiltInto, everyRunReads, workspaceAt } from "#/scripts/apps-reached.ts";
import { gitRun } from "#/scripts/git.ts";
import { importClosure, withoutTypeImports } from "#/scripts/import-closure.ts";
import { type Manifest, scriptFilesIn } from "#/scripts/repository.ts";
import { fileNamedBy, insideOf, posix } from "#/scripts/subpath.ts";

const importStatement =
  /\b(?:import|export)\s+(?:type\s+)?([\w*{][^"';]*?)\s+from\s*["']([^"']+)["']/g;
const wholeImport = /\bimport\s*\(\s*["']([^"']+)["']|\bimport\s+["']([^"']+)["']/g;
const namedReexport = /export\s+(?:type\s+)?\{([^}]*)\}\s*from\s*"([^"]+)";/g;
const onlySections = /\bshowsOnly\(([^)]*)\)/;
const quoted = /"([^"]+)"/g;
const builtFile = /["'`]([\w.-]+)\.js["'`]/g;
const sourceExtensions = [".ts", ".tsx"];
const notBuilt = /^(?:spec|tests)\/|\.md$/;

type Imported = { readonly specifier: string; readonly names: readonly string[] | "all" };
type Package = { readonly directory: string; readonly manifest: Manifest };

function namesIn(clause: string): string[] {
  return clause
    .split(",")
    .map((each) =>
      each
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/),
    )
    .filter(([name]) => name !== "")
    .map(([name = ""]) => name);
}

function importsOf(source: string): Imported[] {
  const named = [...source.matchAll(importStatement)].map(
    ([, clause = "", specifier = ""]): Imported => ({
      specifier,
      names: /^\{[^}]*\}$/.test(clause) ? namesIn(clause.slice(1, -1)) : "all",
    }),
  );
  const whole = [...source.matchAll(wholeImport)].map(([, called, bare]): Imported => ({
    specifier: called ?? bare ?? "",
    names: "all",
  }));
  return [...named, ...whole];
}

function reexportsOf(source: string): ReadonlyMap<string, string> {
  return new Map(
    [...source.matchAll(namedReexport)].flatMap(([, clause = "", from = ""]) =>
      clause
        .split(",")
        .map((each) => each.trim().replace(/^type\s+/, ""))
        .filter((each) => each !== "")
        .map((each) => [each.split(/\s+as\s+/).at(-1) ?? each, from] as const),
    ),
  );
}

function exportStatementsOf(source: string): ReadonlySet<string> | undefined {
  if (source.replace(namedReexport, "").trim() !== "") return undefined;
  return new Set([...source.matchAll(namedReexport)].map(([statement]) => statement));
}

function onlyAddsExports(before: string, after: string): boolean {
  const kept = exportStatementsOf(before);
  const now = exportStatementsOf(after);
  if (kept === undefined || now === undefined || !kept.isSubsetOf(now)) return false;
  const exported = [...after.matchAll(namedReexport)].flatMap(([, clause = ""]) => namesIn(clause));
  return new Set(exported).size === exported.length;
}

function read(file: string): string {
  return readFileSync(file, "utf8");
}

export type SectionReach = (file: string, changed: readonly string[]) => string | undefined;

export function sectionReachOf({
  projectRoot,
  configFile,
  app,
  sections,
  base,
}: {
  readonly projectRoot: string;
  readonly configFile: string;
  readonly app: string;
  readonly sections: string;
  readonly base: string;
}): SectionReach {
  const workspace = workspaceAt(projectRoot);
  const directories = [...directoriesBuiltInto(workspace, [app])];
  const packages = directories.flatMap((directory): Package[] => {
    const manifest = workspace.get(directory);
    return directory === app || manifest === undefined ? [] : [{ directory, manifest }];
  });
  const entryOf = ({ directory }: Package) => join(projectRoot, directory, "src/index.ts");
  const sourcesIn = (directory: string) =>
    scriptFilesIn(join(projectRoot, directory)).map((file) => join(projectRoot, directory, file));

  const modulesOf = ({ specifier, names }: Imported): string[] => {
    const owner = packages.find(
      ({ manifest }) => specifier === manifest.name || specifier.startsWith(`${manifest.name}/`),
    );
    if (owner === undefined || specifier.endsWith(".css")) return [];
    const entry = entryOf(owner);
    if (specifier !== owner.manifest.name || names === "all" || !existsSync(entry))
      return sourcesIn(join(owner.directory, "src"));
    const reexports = reexportsOf(read(entry));
    return names.flatMap((name) => {
      const from = reexports.get(name);
      const module = from === undefined ? undefined : fileNamedBy(entry, from);
      return module === undefined ? sourcesIn(join(owner.directory, "src")) : [module];
    });
  };

  const closureOf = (entries: readonly string[], literals: boolean): ReadonlySet<string> => {
    const reached = new Set<string>();
    let next = [...entries];
    while (next.length > 0) {
      const found = importClosure(next, {
        atRunTime: true,
        ...(literals ? { literalsFrom: projectRoot } : {}),
      }).filter((file) => !reached.has(file));
      for (const file of found) reached.add(file);
      next = found
        .filter((file) => sourceExtensions.includes(extname(file)))
        .flatMap((file) => importsOf(withoutTypeImports(read(file))).flatMap(modulesOf))
        .filter((file) => !reached.has(file));
    }
    return new Set([...reached].map((file) => posix(relative(projectRoot, file))));
  };

  const sectionFiles = sourcesIn(sections).filter((file) => file.endsWith("Section.tsx"));
  const frame = sourcesIn(app).filter((file) => {
    const path = posix(relative(join(projectRoot, app), file));
    return !path.startsWith("tests/") && !insideOf(join(projectRoot, sections), file);
  });
  const buildFiles = packages.flatMap(({ directory }) =>
    sourcesIn(directory).filter((file) => dirname(file) === join(projectRoot, directory)),
  );
  const builtByName = packages.flatMap(({ directory }) =>
    buildFiles
      .filter((file) => dirname(file) === join(projectRoot, directory))
      .flatMap((file) => [...read(file).matchAll(builtFile)])
      .flatMap(([, name = ""]) =>
        sourceExtensions.map((extension) =>
          join(projectRoot, directory, "src", `${name}${extension}`),
        ),
      )
      .filter((file) => existsSync(file)),
  );
  const everyTestReads = new Set([
    ...everyRunReads,
    ...closureOf([join(projectRoot, configFile), ...frame, ...buildFiles, ...builtByName], true),
  ]);

  const reachesEveryTest = (file: string): boolean => {
    if (everyTestReads.has(file)) return true;
    const styles = extname(file) === ".css" && directories.some((each) => insideOf(each, file));
    if (styles) return true;
    if (insideOf(app, file))
      return !insideOf(sections, file) && !insideOf(join(app, "tests"), file);
    const owner = packages.find(({ directory }) => insideOf(directory, file));
    if (owner === undefined) return false;
    const path = posix(relative(owner.directory, file));
    if (path === "src/index.ts") {
      const before = gitRun(["show", `${base}:${file}`], { cwd: projectRoot });
      const after = join(projectRoot, file);
      return (
        before.status !== 0 || !existsSync(after) || !onlyAddsExports(before.stdout, read(after))
      );
    }
    return !path.startsWith("src/") && !notBuilt.test(path);
  };

  const sectionsOf = (file: string): readonly string[] | undefined => {
    const call = onlySections.exec(read(file))?.[1];
    if (call === undefined) return undefined;
    const named = [...call.matchAll(quoted)].map(([, path = ""]) => resolve(dirname(file), path));
    return named.length > 0 && named.every((path) => existsSync(path)) ? named : undefined;
  };

  const everySection = closureOf(sectionFiles, true);
  const reads = new Map<string, readonly ReadonlySet<string>[]>();
  const readBy = (file: string): readonly ReadonlySet<string>[] => {
    const known = reads.get(file);
    if (known !== undefined) return known;
    const path = join(projectRoot, file);
    const shown = sectionsOf(path);
    const own = closureOf([path], true);
    const closures = [own, shown === undefined ? everySection : closureOf(shown, true)];
    reads.set(file, closures);
    return closures;
  };

  return (file, changed) =>
    changed.find(reachesEveryTest) ??
    changed.find(
      (path) =>
        readBy(file).some((closure) => closure.has(path)) ||
        (insideOf(sections, path) && sectionsOf(join(projectRoot, file)) === undefined),
    );
}

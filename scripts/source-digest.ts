import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import type { Plugin, ViteDevServer } from "vite-plus";
import { compiledSourcesOf, libraryLayout, type SourceLayout } from "#/scripts/dist-specifiers.ts";
import { type Manifest, repositoryRoot } from "#/scripts/repository.ts";
import { importClosure } from "#/scripts/import-closure.ts";
import { insideOf, posix } from "#/scripts/subpath.ts";

export type BuildRecipe = {
  readonly layout: SourceLayout;
  readonly buildScript: string;
};

type Recorded = {
  readonly outputExtensions: Readonly<Record<string, string>>;
  readonly buildScript: string;
  readonly digest: string;
};

export const sourceDigestFile = "source-digest.json";
const rebuildCommand = "vp run -r build";
export const staleBuild = /was built from other sources than it holds now/;

function shown(path: string): string {
  return insideOf(repositoryRoot, path) ? posix(relative(repositoryRoot, path)) : path;
}

export function buildInputsOf(buildScript: string): string[] {
  return importClosure([buildScript], {
    atRunTime: true,
    onMissing: (file) => {
      throw new Error(`${shown(file)}: the build imports it, but it does not exist.`);
    },
  });
}

function manifestOf(packageRoot: string): Manifest {
  return JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8")) as Manifest;
}

function workspacePackagesIn(packageRoot: string, ranges: Record<string, string> = {}): string[] {
  return Object.entries(ranges)
    .filter(([, range]) => range.startsWith("workspace:"))
    .map(([name]) => join(packageRoot, "node_modules", name));
}

export function librariesConsumedBy(app: string): string[] {
  return workspacePackagesIn(app, manifestOf(app).dependencies)
    .map((linked) => realpathSync(linked))
    .filter((packageRoot) => basename(dirname(packageRoot)) === "packages");
}

function installedVersionsOf(packageRoot: string): string[] {
  const manifest = manifestOf(packageRoot);
  const names = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).sort();
  return names.map((name) => {
    const installed = join(packageRoot, "node_modules", name, "package.json");
    if (!existsSync(installed)) return `${name} not installed`;
    const { version }: { version?: unknown } = JSON.parse(readFileSync(installed, "utf8"));
    return `${name}@${String(version)}`;
  });
}

export function linkedStylesOf(packageRoot: string): string[] {
  return workspacePackagesIn(packageRoot, manifestOf(packageRoot).peerDependencies).flatMap(
    (linked) => {
      const sources = join(linked, "src");
      return globSync("**/*.stylex.ts", { cwd: sources })
        .sort()
        .map((file) => join(sources, file));
    },
  );
}

export function digestOf({ layout, buildScript }: BuildRecipe): string {
  const hash = createHash("sha256");
  const add = (label: string, content: string | Buffer) =>
    hash.update(`${label}\0${content.length}\0`).update(content);
  add("extensions", JSON.stringify(layout.outputExtensions));
  for (const name of compiledSourcesOf(layout)) {
    add(`source ${posix(name)}`, readFileSync(join(layout.sourceDirectory, name)));
  }
  for (const file of buildInputsOf(buildScript)) {
    add(`build input ${posix(relative(layout.packageRoot, file))}`, readFileSync(file));
  }
  for (const file of linkedStylesOf(layout.packageRoot)) {
    add(`linked style ${posix(relative(layout.packageRoot, file))}`, readFileSync(file));
  }
  add("manifest", readFileSync(join(layout.packageRoot, "package.json")));
  add("installed", installedVersionsOf(layout.packageRoot).join("\n"));
  return hash.digest("hex");
}

export async function buildWithASourceDigest(
  recipe: BuildRecipe,
  build: () => Promise<void>,
): Promise<void> {
  const before = digestOf(recipe);
  await build();
  const after = digestOf(recipe);
  if (after !== before) {
    throw new Error(
      `${shown(recipe.layout.packageRoot)}: its sources changed during the build, so dist may hold a mix of both. Run \`${rebuildCommand}\` again.`,
    );
  }
  const recorded: Recorded = {
    outputExtensions: recipe.layout.outputExtensions,
    buildScript: posix(relative(recipe.layout.packageRoot, recipe.buildScript)),
    digest: after,
  };
  writeFileSync(
    join(recipe.layout.outputDirectory, sourceDigestFile),
    `${JSON.stringify(recorded, null, 2)}\n`,
  );
}

function digestFileOf(packageRoot: string): string {
  return join(packageRoot, "dist", sourceDigestFile);
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringRecord(value: unknown): value is Readonly<Record<string, string>> {
  return isRecord(value) && Object.values(value).every((each) => typeof each === "string");
}

function recordedIn(file: string, packageRoot: string): Recorded | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
  if (!isRecord(parsed)) return undefined;
  const { outputExtensions, buildScript, digest } = parsed;
  if (!isStringRecord(outputExtensions) || typeof digest !== "string") return undefined;
  if (typeof buildScript !== "string") return undefined;
  const script = join(packageRoot, buildScript);
  if (!insideOf(packageRoot, script) || !statSync(script, { throwIfNoEntry: false })?.isFile()) {
    return undefined;
  }
  return { outputExtensions, buildScript, digest };
}

export function assertBuiltFromItsSources(packageRoot: string): void {
  const file = digestFileOf(packageRoot);
  const dist = shown(dirname(file));
  if (!existsSync(file)) {
    throw new Error(
      `${dist} holds no ${sourceDigestFile}, so nothing tells which sources it was built from; run \`${rebuildCommand}\`.`,
    );
  }
  const recorded = recordedIn(file, packageRoot);
  if (recorded === undefined) {
    throw new Error(
      `${dist}/${sourceDigestFile} is not a digest this build writes, so nothing tells which sources it was built from; run \`${rebuildCommand}\`.`,
    );
  }
  const recipe = {
    layout: libraryLayout(packageRoot, recorded.outputExtensions),
    buildScript: join(packageRoot, recorded.buildScript),
  };
  if (digestOf(recipe) !== recorded.digest) {
    throw new Error(
      `${dist} was built from other sources than it holds now: ${shown(packageRoot)}'s sources, its build, its manifest or its installed dependencies changed since. Run \`${rebuildCommand}\`.`,
    );
  }
}

export function builtFromItsSources(packageRoots: readonly string[]): Plugin {
  const confirmed = new Set<string>();
  let server: ViteDevServer | undefined;
  let builtByAGlobalSetupLater = false;
  const confirm = (packageRoot: string) => {
    if (confirmed.has(packageRoot)) return;
    assertBuiltFromItsSources(packageRoot);
    confirmed.add(packageRoot);
  };
  const libraryOf = (file: string) =>
    packageRoots.find(
      (root) =>
        insideOf(join(root, "src"), file) ||
        insideOf(join(root, "dist"), file) ||
        file === join(root, "package.json"),
    );
  return {
    name: "osechi:built-from-its-sources",
    configureServer(started) {
      server = started;
      started.watcher.add(packageRoots.map((root) => join(root, "src")));
    },
    configResolved(config) {
      builtByAGlobalSetupLater = Reflect.get(config, "test") !== undefined;
    },
    buildStart() {
      for (const root of packageRoots) {
        this.addWatchFile(digestFileOf(root));
        if (!builtByAGlobalSetupLater) confirm(root);
      }
    },
    load(id) {
      const root = libraryOf(id);
      if (root !== undefined && insideOf(join(root, "dist"), id)) confirm(root);
      return undefined;
    },
    watchChange(id) {
      const root = libraryOf(id);
      if (root === undefined) return;
      confirmed.delete(root);
      for (const environment of Object.values(server?.environments ?? {})) {
        for (const served of environment.moduleGraph.idToModuleMap.values()) {
          if (insideOf(join(root, "dist"), served.id ?? "")) {
            environment.moduleGraph.invalidateModule(served);
          }
        }
      }
    },
  };
}

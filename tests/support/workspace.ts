import { globSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  type Manifest,
  manifestAt,
  manifestPaths,
  repositoryRoot,
  scriptFilesIn,
  scriptFilesInDotDirectoriesIn,
} from "#/scripts/repository.ts";
import { type TypeCheckedProject } from "#/scripts/syntax.ts";
import { type LibraryKind, libraryList, registeredLibraries } from "#/scripts/libraries.ts";
import { git, pathsIn } from "#/scripts/git.ts";

export { workspaceFile } from "#/scripts/workspace-file.ts";
export {
  type Home,
  libraryKindNames,
  libraryList,
  type LibraryRegistration,
  type ModuleCache,
} from "#/scripts/libraries.ts";
export {
  type Dependent,
  type ExportTarget,
  type Installed,
  type Manifest,
  installedVersions,
  listed,
  outsideGeneratedOrInstalled,
  packageManagerAnswerTimeout,
  repositoryRoot,
  rootManifest,
  whyInstalled,
} from "#/scripts/repository.ts";

export function trackedFiles(): string[] {
  return pathsIn(git(["-C", repositoryRoot, "ls-files", "-z"]));
}

export type RuleSet = "every" | "shared" | "none";

export const libraryHome = "packages/*";

export const ownLibraryPeerRange = "workspace:*";

export function runtimeVersions(manifest: Manifest): Record<string, string> {
  return { ...manifest.optionalDependencies, ...manifest.dependencies };
}

export function installedDependencies(manifest: Manifest): [string, string][] {
  return Object.entries({ ...runtimeVersions(manifest), ...manifest.devDependencies });
}

const inTheLibraryHome = /^packages\/[^/]+$/;

export const scriptFiles = scriptFilesIn();

export const scriptFilesInDotDirectories = scriptFilesInDotDirectoriesIn();

export const packages = manifestPaths().map((path) => ({
  path,
  directory: join(repositoryRoot, dirname(path)),
  manifest: manifestAt(path),
}));

export const unlistedLibraries = packages
  .map(({ path }) => dirname(path))
  .filter((directory) => inTheLibraryHome.test(directory) && !(directory in registeredLibraries));

export const listedButAbsent = Object.keys(registeredLibraries).filter(
  (directory) => !packages.some(({ path }) => dirname(path) === directory),
);

export const libraryPackages = packages.flatMap((found) => {
  const registration = registeredLibraries[dirname(found.path)];
  return registration === undefined ? [] : [{ ...found, ...registration }];
});

function librariesOfKind(kind: LibraryKind): typeof libraryPackages {
  return libraryPackages.filter((library) => library.kind === kind);
}

function thePrimitivesPackageName(): string {
  const [found, ...others] = librariesOfKind("primitives");
  const name = found?.manifest.name;
  if (!name || others.length > 0) {
    throw new Error(
      `${libraryList}: list exactly one library of the primitives kind, with a name.`,
    );
  }
  return name;
}

const primitivesPackageName = thePrimitivesPackageName();

export const componentLibraries = librariesOfKind("components");

const frameworkPeers = ["solid-js", "@solidjs/web"];

type LibraryKindTraits = {
  what: string;
  project: TypeCheckedProject;
  allowedNames: readonly string[];
  rules: RuleSet;
};

export const libraryKinds: Readonly<Record<LibraryKind, LibraryKindTraits>> = {
  primitives: {
    what: "the primitives package",
    project: "scripts",
    allowedNames: ["solid-js", "@solidjs/web"],
    rules: "every",
  },
  components: {
    what: "a component library",
    project: "scripts",
    allowedNames: [...frameworkPeers, primitivesPackageName],
    rules: "none",
  },
  logic: {
    what: "a logic library",
    project: "withNodeTypes",
    allowedNames: frameworkPeers,
    rules: "shared",
  },
};

export const libraryNames = libraryPackages.flatMap(({ manifest }) =>
  manifest.name === undefined ? [] : [manifest.name],
);

export const workflowFiles = globSync(".github/workflows/*.{yml,yaml}", { cwd: repositoryRoot });

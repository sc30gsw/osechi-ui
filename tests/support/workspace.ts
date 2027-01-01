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
import {
  componentKinds,
  isRegistered,
  type LibraryFolder,
  type LibraryKind,
  libraryList,
  registeredLibraries,
} from "#/scripts/libraries.ts";
import { git, pathsIn } from "#/scripts/git.ts";

export { workspaceFile } from "#/scripts/workspace-file.ts";
export { libraryKindNames, libraryList } from "#/scripts/libraries.ts";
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

export type RuleSet = "every" | "shared" | "modules" | "none";

export type Home = { file: string; fn?: string };

export type ModuleCache = { file: string; name: string };

export type LibraryRegistration = {
  kind: LibraryKind;
  errorBoundaries: readonly Required<Home>[];
  caches?: readonly ModuleCache[];
};

export const cacheList = "caches in tests/support/workspace.ts";

export const errorBoundaryList = "errorBoundaries in tests/support/workspace.ts";

const errorBoundaries: { readonly [Folder in LibraryFolder]?: readonly Required<Home>[] } = {
  "packages/dates": [{ file: "internal-labels.ts", fn: "readableLocale" }],
  "packages/primitives": [
    { file: "internal-access.ts", fn: "optionIfLoaded" },
    { file: "internal-access.ts", fn: "optionOrLast" },
    { file: "internal-attachment.ts", fn: "createAttachments" },
    { file: "internal-browser-value.ts", fn: "whereAllowed" },
    { file: "internal-scrub.ts", fn: "runEach" },
    { file: "internal-storage.ts", fn: "parsedOrAsWritten" },
    { file: "internal-storage.ts", fn: "unlessRefused" },
  ],
  "packages/dropzone": [{ file: "internal-dropzone.ts", fn: "outcomeOf" }],
  "packages/form": [
    { file: "internal-validate.ts", fn: "messageOf" },
    { file: "internal-validate.ts", fn: "runRule" },
    { file: "internal-values.ts", fn: "readWith" },
    { file: "is-json-string.ts", fn: "isJSONString" },
  ],
};

const caches: { readonly [Folder in LibraryFolder]?: readonly ModuleCache[] } = {
  "packages/dates": [{ file: "internal-names.ts", name: "nameLists" }],
};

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
  .filter((directory) => inTheLibraryHome.test(directory) && !isRegistered(directory));

export const listedButAbsent = Object.keys(registeredLibraries).filter(
  (directory) => !packages.some(({ path }) => dirname(path) === directory),
);

export const libraryPackages = packages.flatMap((found) => {
  const folder = dirname(found.path);
  if (!isRegistered(folder)) return [];
  const registration: LibraryRegistration = {
    kind: registeredLibraries[folder],
    errorBoundaries: errorBoundaries[folder] ?? [],
    caches: caches[folder] ?? [],
  };
  return [{ ...found, ...registration }];
});

function librariesOfKind(kind: LibraryKind): typeof libraryPackages {
  return libraryPackages.filter((library) => library.kind === kind);
}

function nameOfTheOnly(kind: LibraryKind): string {
  const [found, ...others] = librariesOfKind(kind);
  const name = found?.manifest.name;
  if (!name || others.length > 0) {
    throw new Error(`${libraryList}: list exactly one library of the ${kind} kind, with a name.`);
  }
  return name;
}

export const componentLibraries = componentKinds.flatMap(librariesOfKind);

const frameworkPeers = ["solid-js", "@solidjs/web"];

const everyModule = /\.ts$/;

export const kebabCaseModule = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.ts$/;

type LibraryKindTraits = {
  what: string;
  project: TypeCheckedProject;
  allowedNames: readonly string[];
  modules: RegExp;
  rules: RuleSet;
};

export const libraryKinds: Readonly<Record<LibraryKind, LibraryKindTraits>> = {
  primitives: {
    what: "the primitives package",
    project: "scripts",
    allowedNames: ["solid-js", "@solidjs/web"],
    modules: everyModule,
    rules: "every",
  },
  components: {
    what: "a component library",
    project: "scripts",
    allowedNames: [...frameworkPeers, nameOfTheOnly("primitives")],
    modules: everyModule,
    rules: "none",
  },
  extension: {
    what: "a component library built on the core",
    project: "withNodeTypes",
    allowedNames: [...frameworkPeers, nameOfTheOnly("primitives"), nameOfTheOnly("components")],
    modules: kebabCaseModule,
    rules: "modules",
  },
  composed: {
    what: "a library composed of the components",
    project: "scripts",
    allowedNames: [...frameworkPeers, nameOfTheOnly("primitives"), nameOfTheOnly("components")],
    modules: everyModule,
    rules: "none",
  },
  logic: {
    what: "a logic library",
    project: "withNodeTypes",
    allowedNames: frameworkPeers,
    modules: everyModule,
    rules: "shared",
  },
};

export const libraryNames = libraryPackages.flatMap(({ manifest }) =>
  manifest.name === undefined ? [] : [manifest.name],
);

export const workflowFiles = globSync(".github/workflows/*.{yml,yaml}", { cwd: repositoryRoot });

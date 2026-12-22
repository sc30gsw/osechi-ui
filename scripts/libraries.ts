import { join } from "node:path";
import { manifestAt, repositoryRoot } from "#/scripts/repository.ts";

export const libraryKindNames = ["primitives", "components", "extension", "logic"] as const;

export type LibraryKind = (typeof libraryKindNames)[number];

export type Home = { file: string; fn?: string };

export type ModuleCache = { file: string; name: string };

export type LibraryRegistration = {
  kind: LibraryKind;
  errorBoundaries: readonly Required<Home>[];
  caches?: readonly ModuleCache[];
};

export const libraryList = "registeredLibraries in scripts/libraries.ts";

export const registeredLibraries: Readonly<Record<string, LibraryRegistration>> = {
  "packages/primitives": {
    kind: "primitives",
    errorBoundaries: [{ file: "internal-browser-value.ts", fn: "whereAllowed" }],
  },
  "packages/core": { kind: "components", errorBoundaries: [] },
  "packages/dates": {
    kind: "extension",
    errorBoundaries: [],
    caches: [{ file: "internal-names.ts", name: "nameLists" }],
  },
  "packages/form": {
    kind: "logic",
    errorBoundaries: [
      { file: "internal-validate.ts", fn: "messageOf" },
      { file: "internal-validate.ts", fn: "runRule" },
      { file: "is-json-string.ts", fn: "isJSONString" },
    ],
  },
};

export type NamedLibrary = {
  readonly kind: LibraryKind;
  readonly name: string;
  readonly folder: string;
  readonly directory: string;
  readonly entry: string;
};

function librariesOfKind(kind: LibraryKind): NamedLibrary[] {
  return Object.entries(registeredLibraries)
    .filter(([, registration]) => registration.kind === kind)
    .map(([folder]) => {
      const { name } = manifestAt(join(folder, "package.json"));
      if (name === undefined) throw new Error(`${folder}/package.json: give the library a name.`);
      const directory = join(repositoryRoot, folder);
      return { kind, name, folder, directory, entry: join(directory, "src/index.ts") };
    });
}

export const componentPackages: readonly NamedLibrary[] = [
  ...librariesOfKind("components"),
  ...librariesOfKind("extension"),
];
export const primitivePackages: readonly NamedLibrary[] = librariesOfKind("primitives");

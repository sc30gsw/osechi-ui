import { join } from "node:path";
import { manifestAt, repositoryRoot } from "#/scripts/repository.ts";

export const libraryKindNames = [
  "primitives",
  "components",
  "extension",
  "composed",
  "logic",
] as const;

export type LibraryKind = (typeof libraryKindNames)[number];

export const componentKinds: readonly LibraryKind[] = ["components", "extension"];

export const libraryList = "registeredLibraries in scripts/libraries.ts";

export const registeredLibraries = {
  "packages/primitives": "primitives",
  "packages/core": "components",
  "packages/animated": "extension",
  "packages/carousel": "extension",
  "packages/colors-generator": "logic",
  "packages/data-grid": "extension",
  "packages/dates": "extension",
  "packages/dropzone": "extension",
  "packages/form": "logic",
  "packages/modals": "composed",
} as const satisfies Readonly<Record<string, LibraryKind>>;

export type LibraryFolder = keyof typeof registeredLibraries;

export function isRegistered(folder: string): folder is LibraryFolder {
  return Object.hasOwn(registeredLibraries, folder);
}

export type NamedLibrary = {
  readonly kind: LibraryKind;
  readonly name: string;
  readonly folder: string;
  readonly directory: string;
  readonly entry: string;
};

function librariesOfKind(wanted: LibraryKind): NamedLibrary[] {
  return Object.entries(registeredLibraries)
    .filter(([, kind]) => kind === wanted)
    .map(([folder, kind]) => {
      const { name } = manifestAt(join(folder, "package.json"));
      if (name === undefined) throw new Error(`${folder}/package.json: give the library a name.`);
      const directory = join(repositoryRoot, folder);
      return { kind, name, folder, directory, entry: join(directory, "src/index.ts") };
    });
}

export const componentPackages: readonly NamedLibrary[] = componentKinds.flatMap(librariesOfKind);

export const composedPackages: readonly NamedLibrary[] = librariesOfKind("composed");

export const logicPackages: readonly NamedLibrary[] = librariesOfKind("logic");

export const primitivePackages: readonly NamedLibrary[] = librariesOfKind("primitives");

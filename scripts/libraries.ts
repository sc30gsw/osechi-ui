import { join } from "node:path";
import { manifestAt, repositoryRoot } from "#/scripts/repository.ts";

export const libraryKindNames = ["primitives", "components", "composed", "logic"] as const;

export type LibraryKind = (typeof libraryKindNames)[number];

export const libraryList = "registeredLibraries in scripts/libraries.ts";

export const registeredLibraries = {
  "packages/primitives": "primitives",
  "packages/core": "components",
  "packages/dropzone": "composed",
  "packages/form": "logic",
  "packages/modals": "composed",
} as const satisfies Readonly<Record<string, LibraryKind>>;

export type LibraryFolder = keyof typeof registeredLibraries;

export function isRegistered(folder: string): folder is LibraryFolder {
  return Object.hasOwn(registeredLibraries, folder);
}

type NamedLibrary = {
  readonly name: string;
  readonly folder: string;
  readonly directory: string;
  readonly entry: string;
};

export const componentPackages: readonly NamedLibrary[] = Object.entries(registeredLibraries)
  .filter(([, kind]) => kind === "components")
  .map(([folder]) => {
    const { name } = manifestAt(join(folder, "package.json"));
    if (name === undefined) throw new Error(`${folder}/package.json: give the library a name.`);
    const directory = join(repositoryRoot, folder);
    return { name, folder, directory, entry: join(directory, "src/index.ts") };
  });

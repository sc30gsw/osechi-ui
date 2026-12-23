import { typeNamedBy } from "#/src/internal-file-types.ts";
import type { FileWithPath } from "#/src/types.ts";

export type FilesSource = Event | readonly FileSystemFileHandle[];

type DroppedItem = DataTransferItem & {
  getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
};

const filesOfTheSystem = [".DS_Store", "Thumbs.db"] as const;

function fixed(value: unknown): PropertyDescriptor {
  return { value, writable: false, configurable: true, enumerable: true };
}

export function withPath(file: File, givenPath?: string): FileWithPath {
  const path = givenPath ?? (file.webkitRelativePath || `./${file.name}`);
  for (const name of ["path", "relativePath"] as const) {
    if (typeof Reflect.get(file, name) !== "string") Object.defineProperty(file, name, fixed(path));
  }
  return file as FileWithPath;
}

function withHandle(file: File, handle: FileSystemHandle, path?: string): FileWithPath {
  return withPath(Object.defineProperty(file, "handle", fixed(handle)), path);
}

function withType(file: FileWithPath): FileWithPath {
  const type = file.type === "" ? typeNamedBy(file.name) : undefined;
  return type === undefined ? file : Object.defineProperty(file, "type", fixed(type));
}

function isFileHandle(handle: FileSystemHandle): handle is FileSystemFileHandle {
  return handle.kind === "file";
}

function isDirectoryHandle(handle: FileSystemHandle): handle is FileSystemDirectoryHandle {
  return handle.kind === "directory";
}

function isDirectoryEntry(entry: FileSystemEntry): entry is FileSystemDirectoryEntry {
  return entry.isDirectory;
}

function isFileEntry(entry: FileSystemEntry): entry is FileSystemFileEntry {
  return entry.isFile;
}

async function filesUnderHandle(
  directory: FileSystemDirectoryHandle,
  path: string,
): Promise<FileWithPath[]> {
  const files: FileWithPath[] = [];
  for await (const child of directory.values()) {
    const childPath = `${path}/${child.name}`;
    if (isDirectoryHandle(child)) files.push(...(await filesUnderHandle(child, childPath)));
    else if (isFileHandle(child)) files.push(withHandle(await child.getFile(), child, childPath));
  }
  return files;
}

async function entriesOf(directory: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = directory.createReader();
  const entries: FileSystemEntry[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => {
      reader.readEntries(resolve, reject);
    });
    if (batch.length === 0) return entries;
    entries.push(...batch);
  }
}

async function filesUnderEntry(entry: FileSystemEntry): Promise<FileWithPath[]> {
  if (isDirectoryEntry(entry)) {
    return (await Promise.all((await entriesOf(entry)).map(filesUnderEntry))).flat();
  }
  if (!isFileEntry(entry)) return [];
  const file = await new Promise<File>((resolve, reject) => {
    entry.file(resolve, reject);
  });
  return [withPath(file, entry.fullPath)];
}

async function filesOfItem(item: DroppedItem): Promise<FileWithPath[]> {
  const entry = item.webkitGetAsEntry();
  const file = item.getAsFile();
  const handle = window.isSecureContext ? await item.getAsFileSystemHandle?.() : undefined;
  if (entry !== null && isDirectoryEntry(entry)) {
    return handle && isDirectoryHandle(handle)
      ? filesUnderHandle(handle, `/${handle.name}`)
      : filesUnderEntry(entry);
  }
  if (handle && isFileHandle(handle)) return [withHandle(file ?? (await handle.getFile()), handle)];
  if (file === null) throw new Error("The browser gave no file for a dropped item.");
  return [withPath(file, entry?.fullPath)];
}

function fileItems(data: DataTransfer): DataTransferItem[] {
  return Array.from(data.items).filter(({ kind }) => kind === "file");
}

function pastedFiles(data: DataTransfer): FileWithPath[] {
  const files = fileItems(data).flatMap((item) => item.getAsFile() ?? []);
  return (files.length > 0 ? files : Array.from(data.files)).map((file) => withPath(file));
}

function withoutFilesOfTheSystem(files: readonly FileWithPath[]): FileWithPath[] {
  return files.filter(({ name }) => !filesOfTheSystem.some((ignored) => ignored === name));
}

function pickedFiles({ target }: Event): FileWithPath[] {
  const files = target !== null && "files" in target ? (target as HTMLInputElement).files : null;
  return Array.from(files ?? []).map((file) => withPath(file));
}

function dataOf(event: Event): DataTransfer | null {
  if ("dataTransfer" in event) return (event as DragEvent).dataTransfer;
  if ("clipboardData" in event) return (event as ClipboardEvent).clipboardData;
  return null;
}

export function carriesFiles(event: Event): boolean {
  const data = dataOf(event);
  return data !== null && (data.types.includes("Files") || fileItems(data).length > 0);
}

export function draggedItems(event: DragEvent): DataTransferItem[] {
  return event.dataTransfer === null ? [] : fileItems(event.dataTransfer);
}

function isHandles(source: FilesSource): source is readonly FileSystemFileHandle[] {
  return Array.isArray(source);
}

async function filesOf(source: FilesSource): Promise<FileWithPath[]> {
  if (isHandles(source)) {
    return (await Promise.all(source.map((handle) => handle.getFile()))).map((file) =>
      withPath(file),
    );
  }
  const data = dataOf(source);
  if (data === null) return pickedFiles(source);
  if (source.type !== "drop") return withoutFilesOfTheSystem(pastedFiles(data));
  return withoutFilesOfTheSystem((await Promise.all(fileItems(data).map(filesOfItem))).flat());
}

export async function readFiles(source: FilesSource): Promise<FileWithPath[]> {
  return (await filesOf(source)).map(withType);
}

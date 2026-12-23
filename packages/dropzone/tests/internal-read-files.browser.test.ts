import { expect, test } from "vite-plus/test";
import { carriesFiles, readFiles } from "#/src/internal-read-files.ts";
import { dataOf } from "#/tests/support/harness.tsx";

type Tree = { [name: string]: File | Tree };

const text = (name: string, type = "") => new File(["x"], name, { type });

function entryOf(name: string, node: File | Tree, parent = ""): FileSystemEntry {
  const fullPath = `${parent}/${name}`;
  if (node instanceof File) {
    return {
      isFile: true,
      isDirectory: false,
      name,
      fullPath,
      file: (give: (file: File) => void) => give(node),
    } as unknown as FileSystemEntry;
  }
  const batches = Object.entries(node).map(([child, under]) => [entryOf(child, under, fullPath)]);
  return {
    isFile: false,
    isDirectory: true,
    name,
    fullPath,
    createReader: () => ({
      readEntries: (give: (entries: FileSystemEntry[]) => void) => give(batches.shift() ?? []),
    }),
  } as unknown as FileSystemEntry;
}

function handleOf(name: string, node: File | Tree): FileSystemHandle {
  const handle =
    node instanceof File
      ? { kind: "file", name, getFile: async () => node }
      : {
          kind: "directory",
          name,
          async *values() {
            for (const [child, under] of Object.entries(node)) yield handleOf(child, under);
          },
        };
  return handle as unknown as FileSystemHandle;
}

type Item = {
  file: File | null;
  entry?: FileSystemEntry;
  handle?: FileSystemHandle | null;
};

function dropOf(items: readonly Item[]): Event {
  const dataTransfer = {
    types: ["Files"],
    items: items.map(({ file, entry, handle }) => ({
      kind: "file",
      getAsFile: () => file,
      webkitGetAsEntry: () => entry ?? null,
      ...(handle === undefined ? {} : { getAsFileSystemHandle: async () => handle }),
    })),
  };
  return Object.assign(new Event("drop"), { dataTransfer });
}

async function pathsOf(source: Parameters<typeof readFiles>[0]): Promise<string[]> {
  return (await readFiles(source)).map(({ path }) => path);
}

const album: Tree = {
  "a.png": text("a.png"),
  ".DS_Store": text(".DS_Store"),
  trip: { "b.png": text("b.png"), "Thumbs.db": text("Thumbs.db") },
};

test("a dropped folder gives every file in it with its path, and none that the system keeps there", async () => {
  expect(await pathsOf(dropOf([{ file: null, entry: entryOf("album", album) }]))).toEqual([
    "/album/a.png",
    "/album/trip/b.png",
  ]);
});

test("a folder is read through its handle where the browser gives one, and each file keeps its own", async () => {
  const files = await readFiles(
    dropOf([
      {
        file: null,
        entry: entryOf("trip", {}),
        handle: handleOf("trip", { "c.png": text("c.png"), deep: { "d.png": text("d.png") } }),
      },
    ]),
  );
  expect(files.map(({ path, handle }) => [path, handle?.name])).toEqual([
    ["/trip/c.png", "c.png"],
    ["/trip/deep/d.png", "d.png"],
  ]);
});

test("a dropped file is the browser's own, with its handle when it has one", async () => {
  const given = text("a.png");
  const other = text("a.png");
  const [file] = await readFiles(
    dropOf([{ file: given, entry: entryOf("a.png", given), handle: handleOf("a.png", other) }]),
  );
  expect(file).toBe(given);
  expect([file?.path, file?.relativePath, file?.handle?.name]).toEqual([
    "./a.png",
    "./a.png",
    "a.png",
  ]);
});

test("a file with no handle is still read, and an item with neither fails", async () => {
  const given = text("a.png");
  expect(await pathsOf(dropOf([{ file: given, handle: null }]))).toEqual(["./a.png"]);
  expect(await pathsOf(dropOf([{ file: null, handle: handleOf("b.png", text("b.png")) }]))).toEqual(
    ["./b.png"],
  );
  await expect(readFiles(dropOf([{ file: null }]))).rejects.toThrow("gave no file");
});

test("a file with no type gets the one its extension names, and a type it has stays", async () => {
  const files = await readFiles(
    dropOf([{ file: text("a.md") }, { file: text("b.md", "text/x") }, { file: text("c") }]),
  );
  expect(files.map(({ type }) => type)).toEqual(["text/markdown", "text/x", ""]);
});

test("a paste, an input and file handles give files with a path, and an input in folder mode its folder's", async () => {
  const pasted = new ClipboardEvent("paste", { clipboardData: dataOf([text("a.png")]) });
  expect(await pathsOf(pasted)).toEqual(["./a.png"]);

  const inFolder = Object.defineProperty(text("b.png"), "webkitRelativePath", {
    value: "album/b.png",
  });
  const input = Object.defineProperty(document.createElement("input"), "files", {
    value: [text("a.png"), inFolder],
  });
  const picked = new Event("change");
  input.dispatchEvent(picked);
  expect(await pathsOf(picked)).toEqual(["./a.png", "album/b.png"]);

  const handle = handleOf("c.png", text("c.png"));
  expect(await pathsOf([handle as FileSystemFileHandle])).toEqual(["./c.png"]);
});

test("a drag carries files when its types or its items say so", () => {
  const withItems = Object.assign(new Event("dragenter"), {
    dataTransfer: { types: ["text/plain"], items: [{ kind: "file" }] },
  });
  const words = new DataTransfer();
  words.setData("text/plain", "words");
  expect(carriesFiles(new DragEvent("dragenter", { dataTransfer: dataOf([text("a")]) }))).toBe(
    true,
  );
  expect(carriesFiles(withItems)).toBe(true);
  expect(carriesFiles(new DragEvent("dragenter", { dataTransfer: words }))).toBe(false);
  expect(carriesFiles(new DragEvent("dragenter"))).toBe(false);
});

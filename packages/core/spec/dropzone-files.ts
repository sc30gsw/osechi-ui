import { expect } from "vite-plus/test";
import { onDropzone, settledEvents } from "#/spec/dropzone-actions.ts";
import type { DropzoneEntry } from "#/spec/dropzone-reference.ts";
import {
  dataOf,
  drag,
  dropOf,
  entryOf,
  errorsOfThePage,
  filesOnRequest,
  paste,
  png,
  textData,
} from "../../../tests/support/file-events.ts";

type Rejection = { readonly file: File; readonly errors: readonly { code: string }[] };

const pdf = new File(["x"], "a.pdf", { type: "application/pdf" });

const file = (name: string, type = "", content = "x") => new File([content], name, { type });

const codesInto =
  (codes: string[]) =>
  (rejections: readonly Rejection[]): void => {
    for (const { file: rejected, errors } of rejections) {
      codes.push(`${rejected.name}: ${errors.map(({ code }) => code).join(", ")}`);
    }
  };

const listed: string[] = [];
const recordOfTypes: string[] = [];
const tooLarge: { readonly file: string; readonly code: string; readonly message: string }[] = [];
const overflow: string[] = [];
const judged: string[] = [];
const withRules: string[] = [];
const paths: string[][] = [];
const given: string[][] = [];
const slow = filesOnRequest();
const leaving = filesOnRequest();
const unreadable = filesOnRequest();

const verdicts = {
  "one.png": { code: "one", message: "One" },
  "list.png": [
    { code: "first", message: "First" },
    { code: "second", message: "Second" },
  ],
  "empty.png": [],
};

const pathsInto =
  (into: string[][]) => (files: readonly { path: string; relativePath: string }[]) =>
    into.push(...files.map(({ path, relativePath }) => [path, relativePath]));

export const dropzoneFiles: readonly DropzoneEntry[] = [
  onDropzone({
    id: "Dropzone.drop.accepted",
    says: "files that pass every rule go to onDropAny with no rejection, then to onDrop, and onReject is not called",
    about: "prop onDrop",
    act: async ({ root, calls }) => {
      expect(drag(root, "drop", [png(), pdf]).defaultPrevented, "the page keeps the drop").toBe(
        true,
      );
      await settledEvents();
      expect(calls).toEqual(["any a.png+a.pdf/", "drop a.png+a.pdf"]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.mixed",
    says: "a drop of files that pass and files that do not calls onDropAny, then onReject, then onDrop, each with its own files",
    about: "prop onReject",
    given: { accept: ["image/png"] },
    act: async ({ root, calls }) => {
      drag(root, "drop", [png(), pdf]);
      await settledEvents();
      expect(calls).toEqual(["any a.png/a.pdf", "reject a.pdf", "drop a.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.rejected",
    says: "a drop with no file that passes goes to onDropAny and onReject, and onDrop is not called",
    about: "prop onDropAny",
    given: { accept: ["image/png"] },
    act: async ({ root, calls }) => {
      drag(root, "drop", [pdf]);
      await settledEvents();
      expect(calls).toEqual(["any /a.pdf", "reject a.pdf"]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.no-files",
    says: "a drop of text calls nothing",
    about: "prop onDropAny",
    act: async ({ root, calls }) => {
      drag(root, "drop", textData());
      await settledEvents();
      expect(calls).toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.folder",
    says: "a dropped folder gives every file in it, at any depth, with its path from the folder",
    about: "prop onDrop",
    given: { onDrop: pathsInto(paths) },
    act: async ({ root }) => {
      paths.length = 0;
      const album = { "a.png": png(), trip: { "b.png": png("b.png") } };
      root.dispatchEvent(dropOf([{ file: null, entry: entryOf("album", album) }]));
      await settledEvents();
      expect(paths).toEqual([
        ["/album/a.png", "/album/a.png"],
        ["/album/trip/b.png", "/album/trip/b.png"],
      ]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.junk-files",
    says: "the .DS_Store and Thumbs.db of a dropped folder reach no callback",
    about: "prop onDropAny",
    act: async ({ root, calls }) => {
      const folder = {
        ".DS_Store": file(".DS_Store"),
        "Thumbs.db": file("Thumbs.db"),
        "a.png": png(),
      };
      root.dispatchEvent(dropOf([{ file: null, entry: entryOf("folder", folder) }]));
      await settledEvents();
      expect(calls).toEqual(["any a.png/", "drop a.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.latest-wins",
    says: "when a second drop comes before the files of the first are read, only the second reaches the callbacks",
    about: "prop getFilesFromEvent",
    given: { getFilesFromEvent: slow.getFilesFromEvent },
    act: async ({ root, calls }) => {
      slow.waiting.length = 0;
      drag(root, "drop");
      drag(root, "drop");
      slow.waiting[1]?.arrive([png("second.png")]);
      slow.waiting[0]?.arrive([png("first.png")]);
      await settledEvents();
      expect(calls).toEqual(["any second.png/", "drop second.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.drop.dispose",
    says: "a Dropzone removed before the files of a drop are read calls nothing",
    about: "prop getFilesFromEvent",
    given: { getFilesFromEvent: leaving.getFilesFromEvent },
    act: async ({ root, calls, leave }) => {
      leaving.waiting.length = 0;
      drag(root, "drop");
      leave();
      leaving.waiting[0]?.arrive([png()]);
      await settledEvents();
      expect(calls).toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.paste.files",
    says: "a pasted file goes through the same rules and callbacks as a dropped one",
    about: "prop onDropAny",
    given: { accept: ["image/png"] },
    act: async ({ root, calls }) => {
      expect(paste(root, dataOf([png(), pdf])).defaultPrevented, "takes the paste").toBe(true);
      await settledEvents();
      expect(calls).toEqual(["any a.png/a.pdf", "reject a.pdf", "drop a.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.paste.text",
    says: "pasted text is left alone",
    about: "prop onDropAny",
    act: async ({ root, calls }) => {
      expect(paste(root, textData()).defaultPrevented, "takes the paste").toBe(false);
      await settledEvents();
      expect(calls).toEqual([]);
    },
  }),
  onDropzone({
    id: "Dropzone.accept.list",
    says: "accept given a list of MIME types rejects a file of another type with file-invalid-type, and gives the list to the input",
    about: "prop accept",
    given: { accept: ["image/png", "image/gif"], onReject: codesInto(listed) },
    act: async ({ root, input, calls }) => {
      listed.length = 0;
      expect(input.accept, "accept of the input").toBe("image/png,image/gif");
      drag(root, "drop", [png(), pdf]);
      await settledEvents();
      expect(listed).toEqual(["a.pdf: file-invalid-type"]);
      expect(calls.at(-1)).toBe("drop a.png");
    },
  }),
  onDropzone({
    id: "Dropzone.accept.record",
    says: "accept given a record of MIME types to extensions takes a file by its type or by its extension, in any case",
    about: "prop accept",
    given: { accept: { "application/x-notes": [".note"] }, onReject: codesInto(recordOfTypes) },
    act: async ({ root, calls }) => {
      recordOfTypes.length = 0;
      drag(root, "drop", [
        file("typed", "APPLICATION/X-NOTES"),
        file("NAMED.NOTE", "text/plain"),
        pdf,
      ]);
      await settledEvents();
      expect(recordOfTypes).toEqual(["a.pdf: file-invalid-type"]);
      expect(calls.at(-1)).toBe("drop typed+NAMED.NOTE");
    },
  }),
  onDropzone({
    id: "Dropzone.accept.wildcard-extensions",
    says: "a wildcard type with extensions shows accept for a dragged file of the type, and rejects it at the drop when its extension is another",
    about: "prop accept",
    given: { accept: { "image/*": [".png"] } },
    act: async ({ root, calls, shown }) => {
      const jpeg = [file("a.jpg", "image/jpeg")];
      drag(root, "dragenter", jpeg);
      await settledEvents();
      expect(shown(), "while over").toBe("accept");
      drag(root, "drop", jpeg);
      await settledEvents();
      expect(calls.at(-1)).toBe("reject a.jpg");
    },
  }),
  onDropzone({
    id: "Dropzone.accept.typeless",
    says: "accept reads the type that the extension names for a file with no type of its own",
    about: "prop accept",
    given: { accept: ["text/markdown"] },
    act: async ({ root, calls }) => {
      drag(root, "drop", [file("notes.md"), file("unknown")]);
      await settledEvents();
      expect(calls).toEqual(["any notes.md/unknown", "reject unknown", "drop notes.md"]);
    },
  }),
  onDropzone({
    id: "Dropzone.accept.invalid",
    says: "an entry of accept that is no MIME type and no extension counts for nothing",
    about: "prop accept",
    given: { accept: ["nonsense"] },
    act: async ({ root, input, calls }) => {
      expect(input.hasAttribute("accept"), "accept of the input").toBe(false);
      drag(root, "drop", [pdf]);
      await settledEvents();
      expect(calls.at(-1)).toBe("drop a.pdf");
    },
  }),
  onDropzone({
    id: "Dropzone.max-size.bytes",
    says: "maxSize takes a file of that many bytes and rejects a larger one with file-too-large and the limit in its message",
    about: "prop maxSize",
    given: {
      maxSize: 3,
      onReject: ([rejection]: { file: File; errors: { code: string; message: string }[] }[]) =>
        tooLarge.push({ file: rejection.file.name, ...rejection.errors[0] }),
    },
    act: async ({ root, calls }) => {
      tooLarge.length = 0;
      drag(root, "drop", [file("fits.txt", "", "123"), file("large.txt", "", "1234")]);
      await settledEvents();
      expect(tooLarge).toEqual([
        { file: "large.txt", code: "file-too-large", message: "File is larger than 3 bytes" },
      ]);
      expect(calls.at(-1)).toBe("drop fits.txt");
    },
  }),
  onDropzone({
    id: "Dropzone.max-files.overflow",
    says: "maxFiles takes the first files up to it and rejects each one after with too-many-files",
    about: "prop maxFiles",
    given: { maxFiles: 2, onReject: codesInto(overflow) },
    act: async ({ root, calls }) => {
      overflow.length = 0;
      drag(root, "drop", ["1.png", "2.png", "3.png"].map(png));
      await settledEvents();
      expect(overflow).toEqual(["3.png: too-many-files"]);
      expect(calls.at(-1)).toBe("drop 1.png+2.png");
    },
  }),
  onDropzone({
    id: "Dropzone.max-files.rejected-first",
    says: "a file that another rule rejects does not count toward maxFiles",
    about: "prop maxFiles",
    given: { maxFiles: 1, accept: ["image/png"] },
    act: async ({ root, calls }) => {
      drag(root, "drop", [pdf, png()]);
      await settledEvents();
      expect(calls).toEqual(["any a.png/a.pdf", "reject a.pdf", "drop a.png"]);
    },
  }),
  onDropzone({
    id: "Dropzone.multiple.false",
    says: "multiple={false} takes the first file of a drop, and the input takes one",
    about: "prop multiple",
    given: { multiple: false },
    act: async ({ root, input, calls, update }) => {
      expect(input.multiple, "multiple of the input").toBe(false);
      drag(root, "drop", ["1.png", "2.png"].map(png));
      await settledEvents();
      expect(calls).toEqual(["any 1.png/2.png", "reject 2.png", "drop 1.png"]);
      update({ multiple: undefined });
      expect(input.multiple, "multiple of the input unless given").toBe(true);
    },
  }),
  onDropzone({
    id: "Dropzone.validator.errors",
    says: "validator rejects a file by an error or a list of errors, and passes it by an empty list or null",
    about: "prop validator",
    given: {
      validator: ({ name }: File) => verdicts[name as keyof typeof verdicts] ?? null,
      onReject: codesInto(judged),
    },
    act: async ({ root, calls }) => {
      judged.length = 0;
      drag(root, "drop", ["one.png", "list.png", "empty.png", "null.png"].map(png));
      await settledEvents();
      expect(judged).toEqual(["one.png: one", "list.png: first, second"]);
      expect(calls.at(-1)).toBe("drop empty.png+null.png");
    },
  }),
  onDropzone({
    id: "Dropzone.validator.with-rules",
    says: "a file that breaks accept, maxSize and validator is rejected with the error of each, in that order",
    about: "prop validator",
    given: {
      accept: ["image/png"],
      maxSize: 0,
      validator: () => ({ code: "own", message: "Own" }),
      onReject: codesInto(withRules),
    },
    act: async ({ root }) => {
      withRules.length = 0;
      drag(root, "drop", [pdf]);
      await settledEvents();
      expect(withRules).toEqual(["a.pdf: file-invalid-type, file-too-large, own"]);
    },
  }),
  onDropzone({
    id: "Dropzone.validator.drag",
    says: "with a validator, files that pass the other rules show idle while they are over it, and the validator waits for the drop",
    about: "prop validator",
    given: {
      validator: () => {
        throw new Error("validator ran before the drop");
      },
    },
    act: async ({ root, shown }) => {
      drag(root, "dragenter");
      await settledEvents();
      expect(shown()).toBe("idle");
    },
  }),
  onDropzone({
    id: "Dropzone.validator.throws",
    says: "an error that validator throws reaches the page as an uncaught error, and no callback runs",
    about: "prop validator",
    given: {
      validator: () => {
        throw new Error("own check failed");
      },
    },
    act: async ({ root, calls }) => {
      const uncaught: unknown[] = [];
      const hear = (event: PromiseRejectionEvent) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        uncaught.push(String(event.reason));
      };
      window.addEventListener("unhandledrejection", hear, { capture: true });
      drag(root, "drop");
      await settledEvents();
      await settledEvents();
      window.removeEventListener("unhandledrejection", hear, { capture: true });
      expect([uncaught, calls]).toEqual([["Error: own check failed"], []]);
    },
  }),
  onDropzone({
    id: "Dropzone.files.path",
    says: "a dropped file has path and relativePath: ./ and its name where the browser gives a file handle, / and its name where it gives an entry alone",
    about: "prop onDrop",
    given: { onDrop: pathsInto(paths) },
    act: async ({ root }) => {
      paths.length = 0;
      const [held, entered] = [png(), png("b.png")];
      const handle = { kind: "file", name: "a.png", getFile: async () => held };
      root.dispatchEvent(
        dropOf([
          { file: held, entry: entryOf("a.png", held), handle: handle as FileSystemFileHandle },
          { file: entered, entry: entryOf("b.png", entered) },
        ]),
      );
      await settledEvents();
      expect(paths).toEqual([
        ["./a.png", "./a.png"],
        ["/b.png", "/b.png"],
      ]);
    },
  }),
  onDropzone({
    id: "Dropzone.files.custom",
    says: "getFilesFromEvent gives the files in place of the event, and each has path and relativePath, its webkitRelativePath when it has one",
    about: "prop getFilesFromEvent",
    given: {
      getFilesFromEvent: async () => [
        png(),
        Object.defineProperty(png("b.png"), "webkitRelativePath", { value: "album/b.png" }),
      ],
      onDrop: pathsInto(given),
    },
    act: async ({ root }) => {
      given.length = 0;
      drag(root, "drop", [pdf]);
      await settledEvents();
      expect(given).toEqual([
        ["./a.png", "./a.png"],
        ["album/b.png", "album/b.png"],
      ]);
    },
  }),
  onDropzone({
    id: "Dropzone.files.custom-rejects",
    says: "an error of getFilesFromEvent reaches the page as an uncaught error, and no callback runs",
    about: "prop getFilesFromEvent",
    given: { getFilesFromEvent: unreadable.getFilesFromEvent },
    act: async ({ root, calls }) => {
      unreadable.waiting.length = 0;
      const errors = errorsOfThePage();
      drag(root, "drop");
      unreadable.waiting[0]?.fail("unreadable");
      await settledEvents();
      expect([errors, calls]).toEqual([["unreadable"], []]);
    },
  }),
];

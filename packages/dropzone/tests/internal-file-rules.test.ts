import { expect, test, vi } from "vite-plus/test";
import { type FileRules, judgeDrag, judgeDrop } from "#/src/internal-file-rules.ts";
import type { FileWithPath } from "#/src/types.ts";

const anything: FileRules = {
  accept: undefined,
  maxSize: Number.POSITIVE_INFINITY,
  multiple: true,
  maxFiles: undefined,
  validator: undefined,
};

function file(name: string, type = "image/png", size = 1): FileWithPath {
  const made = new File([new Uint8Array(size)], name, { type });
  return Object.assign(made, { path: `./${name}`, relativePath: `./${name}` });
}

const item = (type: string) =>
  ({ kind: "file", type, getAsFile: () => null }) as unknown as DataTransferItem;

function judged(files: FileWithPath[], rules: Partial<FileRules>) {
  const { accepted, rejected } = judgeDrop(files, { ...anything, ...rules });
  return {
    accepted: accepted.map(({ name }) => name),
    rejected: rejected.map((each) => [each.file.name, ...each.errors.map(({ code }) => code)]),
  };
}

test("only the files over maxFiles are rejected, and a rejected file does not use up the limit", () => {
  expect(judged([file("a"), file("b"), file("c")], { maxFiles: 2 })).toEqual({
    accepted: ["a", "b"],
    rejected: [["c", "too-many-files"]],
  });
  expect(
    judged([file("a", "text/csv"), file("b"), file("c")], { maxFiles: 1, accept: ["image/png"] }),
  ).toEqual({
    accepted: ["b"],
    rejected: [
      ["a", "file-invalid-type"],
      ["c", "too-many-files"],
    ],
  });
});

test("maxFiles 0 is no limit, and multiple false takes one file whatever maxFiles says", () => {
  expect(judged([file("a"), file("b")], { maxFiles: 0 }).rejected).toEqual([]);
  expect(judged([file("a"), file("b")], { multiple: false, maxFiles: 2 })).toEqual({
    accepted: ["a"],
    rejected: [["b", "too-many-files"]],
  });
});

test("a file of maxSize passes and one a byte larger does not", () => {
  expect(judged([file("a", "", 2), file("b", "", 3)], { maxSize: 2 })).toEqual({
    accepted: ["a"],
    rejected: [["b", "file-too-large"]],
  });
});

test.each([
  [1, "1 byte"],
  [1023, "1023 bytes"],
  [1024, "1 KB"],
  [1111, "1.08 KB"],
  [5 * 1024 ** 2, "5 MB"],
])("a maxSize of %i reads %s in the message", (maxSize, text) => {
  const { rejected } = judgeDrop([file("a", "", maxSize + 1)], {
    ...anything,
    maxSize,
  });
  expect(rejected[0]?.errors).toEqual([
    { code: "file-too-large", message: `File is larger than ${text}` },
  ]);
});

test("a file over the limit is told so", () => {
  const { rejected } = judgeDrop([file("a"), file("b")], { ...anything, maxFiles: 1 });
  expect(rejected[0]?.errors).toEqual([{ code: "too-many-files", message: "Too many files" }]);
});

test("a wrong type is told with what is accepted", () => {
  const messages = (accept: readonly string[]) =>
    judgeDrop([file("a", "text/csv")], { ...anything, accept }).rejected[0]?.errors;
  expect(messages(["image/png"])).toEqual([
    { code: "file-invalid-type", message: "File type must be image/png" },
  ]);
  expect(messages(["image/png", "image/gif"])).toEqual([
    { code: "file-invalid-type", message: "File type must be one of image/png, image/gif" },
  ]);
});

test("a validator rejects with one error or a list, after the built-in errors, and passes with null or an empty list", () => {
  const own = { code: "own", message: "No" };
  const rules = { accept: ["image/png"], maxSize: 1 };
  expect(judged([file("a", "", 2)], { ...rules, validator: () => own }).rejected).toEqual([
    ["a", "file-invalid-type", "file-too-large", "own"],
  ]);
  expect(judged([file("a")], { validator: () => [own, own] }).rejected).toEqual([
    ["a", "own", "own"],
  ]);
  expect(judged([file("a")], { validator: () => [] }).accepted).toEqual(["a"]);
  expect(judged([file("a")], { validator: () => null }).accepted).toEqual(["a"]);
});

test.each([
  ["a type that passes", ["image/png"], {}, "accept"],
  ["a type that does not", ["text/csv"], {}, "reject"],
  ["no type, which only the drop can tell", [""], {}, "accept"],
  ["as many items as maxFiles", ["image/png", "image/gif"], { maxFiles: 2 }, "accept"],
  ["one type that passes beside one that does not", ["image/png", "text/csv"], {}, "reject"],
  ["more items than maxFiles", ["image/png", "image/png"], { maxFiles: 1 }, "reject"],
  ["two items with multiple false", ["image/png", "image/png"], { multiple: false }, "reject"],
  ["nothing", [], {}, "idle"],
])("a drag of %s shows %4$s", (_what, types, rules, shown) => {
  expect(judgeDrag(types.map(item), { ...anything, accept: ["image/*"], ...rules })).toBe(shown);
});

test("a drag never runs the validator, stays idle where it could still reject, and rejects what no validator can save", () => {
  const validator = vi.fn(() => null);
  const rules = { ...anything, accept: ["image/*"], validator };
  expect(judgeDrag([item("image/png")], rules)).toBe("idle");
  expect(judgeDrag([item("text/csv")], rules)).toBe("reject");
  expect(validator).not.toHaveBeenCalled();
});

test("a drag that gives files reads their size too", () => {
  expect(judgeDrag([file("a", "", 3)], { ...anything, maxSize: 2 })).toBe("reject");
});

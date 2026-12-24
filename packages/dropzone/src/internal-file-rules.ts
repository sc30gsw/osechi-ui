import { ErrorCode } from "#/src/constants.ts";
import { acceptOfDrag, acceptOfDrop, isAccepted } from "#/src/internal-accept.ts";
import type { DragShown } from "#/src/internal-dropzone-states.ts";
import type { AcceptedFiles, FileError, FileRejection, FileWithPath } from "#/src/types.ts";

export type FileValidator = (file: FileWithPath) => FileError | readonly FileError[] | null;

export type FileRules = {
  readonly accept?: AcceptedFiles | undefined;
  readonly maxSize?: number | undefined;
  readonly multiple: boolean;
  readonly maxFiles?: number | undefined;
  readonly validator?: FileValidator | undefined;
};

export type JudgedFiles = { accepted: FileWithPath[]; rejected: FileRejection[] };

const sizeUnits = ["KB", "MB", "GB", "TB", "PB"] as const;

function sizeText(bytes: number): string {
  if (bytes < 1024) return `${bytes} ${bytes === 1 ? "byte" : "bytes"}`;
  const power = Math.min(Math.floor(Math.log2(bytes) / 10), sizeUnits.length);
  return `${Number((bytes / 1024 ** power).toFixed(2))} ${sizeUnits[power - 1]}`;
}

function wrongType(accept: string | undefined): FileError {
  const types = (accept ?? "").split(",");
  const named = types.length > 1 ? `one of ${types.join(", ")}` : types[0];
  return { code: ErrorCode.FileInvalidType, message: `File type must be ${named}` };
}

function fits(file: File, rules: FileRules): boolean {
  return rules.maxSize === undefined || file.size <= rules.maxSize;
}

function tooLarge(maxSize = 0): FileError {
  return { code: ErrorCode.FileTooLarge, message: `File is larger than ${sizeText(maxSize)}` };
}

function errorsOf(file: FileWithPath, accept: string | undefined, rules: FileRules): FileError[] {
  const given = rules.validator?.(file) ?? [];
  return [
    ...(isAccepted(file, accept) ? [] : [wrongType(accept)]),
    ...(fits(file, rules) ? [] : [tooLarge(rules.maxSize)]),
    ...(isError(given) ? [given] : given),
  ];
}

function isError(given: FileError | readonly FileError[]): given is FileError {
  return !Array.isArray(given);
}

function fileLimit(rules: FileRules): number {
  if (!rules.multiple) return 1;
  return rules.maxFiles !== undefined && rules.maxFiles >= 1
    ? rules.maxFiles
    : Number.POSITIVE_INFINITY;
}

export function judgeDrop(files: readonly FileWithPath[], rules: FileRules): JudgedFiles {
  const accept = acceptOfDrop(rules.accept);
  const judged = files.map((file) => ({ file, errors: errorsOf(file, accept, rules) }));
  const passed = judged.filter(({ errors }) => errors.length === 0).map(({ file }) => file);
  const limit = fileLimit(rules);
  return {
    accepted: passed.slice(0, limit),
    rejected: [
      ...judged.filter(({ errors }) => errors.length > 0),
      ...passed.slice(limit).map((file) => ({
        file,
        errors: [{ code: ErrorCode.TooManyFiles, message: "Too many files" }],
      })),
    ],
  };
}

function canPassLater(
  item: File | DataTransferItem,
  accept: string | undefined,
  rules: FileRules,
): boolean {
  if ("getAsFile" in item) return item.type === "" || isAccepted({ type: item.type }, accept);
  return isAccepted(item, accept) && fits(item, rules);
}

export function judgeDrag(
  items: readonly (File | DataTransferItem)[],
  rules: FileRules,
): DragShown {
  if (items.length === 0) return "idle";
  const accept = acceptOfDrag(rules.accept);
  const canPass =
    items.length <= fileLimit(rules) && items.every((item) => canPassLater(item, accept, rules));
  if (!canPass) return "reject";
  return rules.validator === undefined ? "accept" : "idle";
}

/** Why a file was rejected. `code` is one of `ErrorCode`, or what a `validator` gave. */
export type FileError = { message: string; code: string };

/** A file that did not pass, with every reason. */
export type FileRejection = { file: FileWithPath; errors: readonly FileError[] };

/**
 * A file with the path it was dropped or picked at: its place in the folder it came with, or `./`
 * or `/` and its name. `handle` is there when the browser gives one with a drop.
 */
export type FileWithPath = File & {
  readonly path: string;
  readonly relativePath: string;
  readonly handle?: FileSystemFileHandle;
};

/**
 * The files to take: a list of MIME types and extensions, or a record of MIME types to the
 * extensions to take with each.
 */
export type AcceptedFiles =
  | readonly string[]
  | Readonly<Record<string, string | readonly string[]>>;

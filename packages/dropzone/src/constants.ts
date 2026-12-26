/** The `code` of an error. The built-in rules give all but `FileTooSmall`, which a `validator` can return. */
export const ErrorCode = {
  FileInvalidType: "file-invalid-type",
  FileTooLarge: "file-too-large",
  FileTooSmall: "file-too-small",
  TooManyFiles: "too-many-files",
} as const;

/** One of the values of `ErrorCode`. */
export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

/** The MIME types of common files, by their usual extension. */
export const MIME_TYPES = {
  png: "image/png",
  gif: "image/gif",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  webp: "image/webp",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
  mp4: "video/mp4",
  zip: "application/zip",
  rar: "application/x-rar",
  "7z": "application/x-7z-compressed",
  csv: "text/csv",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  exe: "application/vnd.microsoft.portable-executable",
} as const;

/** The image types of `MIME_TYPES`. */
export const IMAGE_MIME_TYPE = [
  MIME_TYPES.png,
  MIME_TYPES.gif,
  MIME_TYPES.jpeg,
  MIME_TYPES.svg,
  MIME_TYPES.webp,
  MIME_TYPES.avif,
  MIME_TYPES.heic,
  MIME_TYPES.heif,
] as const;

/** The type of PDF files. */
export const PDF_MIME_TYPE = [MIME_TYPES.pdf] as const;

/** The types of Word documents, old and new. */
export const MS_WORD_MIME_TYPE = [MIME_TYPES.doc, MIME_TYPES.docx] as const;

/** The types of Excel sheets, old and new. */
export const MS_EXCEL_MIME_TYPE = [MIME_TYPES.xls, MIME_TYPES.xlsx] as const;

/** The types of PowerPoint slides, old and new. */
export const MS_POWERPOINT_MIME_TYPE = [MIME_TYPES.ppt, MIME_TYPES.pptx] as const;

/** The type of Windows programs. */
export const EXE_MIME_TYPE = [MIME_TYPES.exe] as const;

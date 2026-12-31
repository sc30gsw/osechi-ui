import {
  EXE_MIME_TYPE,
  IMAGE_MIME_TYPE,
  MIME_TYPES,
  MS_EXCEL_MIME_TYPE,
  MS_POWERPOINT_MIME_TYPE,
  MS_WORD_MIME_TYPE,
  PDF_MIME_TYPE,
} from "@osechi/dropzone";

export const dropzoneSettingsId = "files-by-kind";

export const fileKinds = {
  Images: IMAGE_MIME_TYPE,
  "PDF files": PDF_MIME_TYPE,
  "Word documents": MS_WORD_MIME_TYPE,
  "Excel sheets": MS_EXCEL_MIME_TYPE,
  "PowerPoint slides": MS_POWERPOINT_MIME_TYPE,
  Programs: EXE_MIME_TYPE,
  "ZIP archives": [MIME_TYPES.zip],
} satisfies Record<string, readonly string[]>;

export type FileKind = keyof typeof fileKinds;

export const isFileKind = (name: string): name is FileKind => Object.hasOwn(fileKinds, name);

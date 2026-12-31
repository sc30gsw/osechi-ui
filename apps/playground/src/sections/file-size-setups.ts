import type { FileSizeProps } from "@osechi/core";

export const fileSizeSectionId = "a-size-as-text";

export const fileSizeNames = {
  written: "The size as text",
  settings: "How it is written",
  bytes: "Bytes",
} as const;

export const fileSizeAtFirst = {
  value: 1_450_000,
  written: "1.45 MB",
  download: "Download, 1.45 megabytes",
} as const;

export const fileSizeSettings = [
  { name: "Count by 1024", given: { unitSystem: "binary" }, written: "1.38 MiB" },
  { name: "Bits", given: { unit: "bit" }, written: "1.45 Mb" },
  { name: "The unit as a word", given: { unitDisplay: "long" }, written: "1.45 megabytes" },
  { name: "No space", given: { unitDisplay: "narrow" }, written: "1.45MB" },
  { name: "Whole numbers", given: { maximumFractionDigits: 0 }, written: "1 MB" },
  { name: "In German", given: { locale: "de-DE" }, written: "1,45 MB" },
] as const satisfies readonly {
  readonly name: string;
  readonly given: FileSizeProps;
  readonly written: string;
}[];

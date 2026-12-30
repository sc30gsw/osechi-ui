import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootOf,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

const inTheHeadOrFoot = ":is(thead > tr > *, tfoot > tr > *)";
const separator = "--osechi-color-separator";
const muted = "--osechi-color-muted";
const page = "--osechi-color-body";
const tray = "--osechi-color-surface-secondary";

export const tableContrast: PartContrast = {
  exceptions: [
    ...[
      rootOf("Table"),
      `${componentPart("Table", rootPart, '[data-variant="vertical"]')} ${rootOf("TableTh")}`,
      componentPart("TableTh", rootPart, inTheHeadOrFoot),
    ].flatMap((part) => excused("edge", separator, tray, bothSchemes, part)),
    ...[
      componentPart("Table", rootPart, '[data-variant="transparent"]'),
      rootOf("TableTd"),
      componentPart("TableTd", "root::before", "default"),
      rootOf("TableTh"),
      componentPart("TableTh", "root::before", "default"),
    ].flatMap((part) => excused("edge", separator, page, bothSchemes, part)),
    ...excused("text", muted, page, ["light"], rootOf("TableCaption")),
    ...excused("text", muted, tray, ["light"], componentPart("TableTh", rootPart, inTheHeadOrFoot)),
  ],
};

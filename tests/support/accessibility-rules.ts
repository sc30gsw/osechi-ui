import { colorContrastRule } from "#/tests/support/contrast-exceptions.ts";

const openTreeItem = '[role="treeitem"][aria-expanded="true"]';

export const accessibilityRules = [
  colorContrastRule,
  { id: "label-content-name-mismatch", selector: `*:not(${openTreeItem})` },
];

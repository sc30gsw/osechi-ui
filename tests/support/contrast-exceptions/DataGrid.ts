import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

export const dataGridContrast: PartContrast = {
  exceptions: [
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-surface-secondary",
      ["light"],
      componentPart("DataGrid", "th", "default"),
    ),
    ...["root", "th"].flatMap((part) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-surface-secondary",
        bothSchemes,
        componentPart("DataGrid", part, "default"),
      ),
    ),
    ...["default", '[data-row-borders="subtle"]'].flatMap((condition) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-body",
        bothSchemes,
        componentPart("DataGrid", "td", condition),
      ),
    ),
    ...excused(
      "edge",
      "--osechi-color-fill",
      "--osechi-color-body",
      bothSchemes,
      componentPart("DataGrid", "td", '[data-row-borders="subtle"]'),
    ),
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      componentPart("DataGrid", "tr::after", "default"),
    ),
    ...excused(
      "edge",
      "--osechi-color-fill",
      "--osechi-color-body",
      bothSchemes,
      componentPart("DataGrid", "tr::after", '[data-row-borders="subtle"]'),
    ),
  ],
  labels: [stableClass("DataGrid", "headerLabel")],
  drawnOverAPart: [{ component: "DataGrid", name: "tr", part: "tbody", shownIn: "default" }],
};

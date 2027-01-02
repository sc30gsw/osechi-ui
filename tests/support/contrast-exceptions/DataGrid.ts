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
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-surface-secondary",
      ["light"],
      componentPart("DataGrid", "dragHandle", "default"),
    ),
    ...["expandIcon", "treeToggle"].flatMap((part) => [
      ...excused(
        "text",
        "--osechi-color-muted",
        "--osechi-color-surface-secondary",
        ["light"],
        componentPart("DataGrid", part, "default"),
      ),
      ...excused(
        "text",
        "--osechi-color-muted",
        "--osechi-color-body",
        ["light"],
        componentPart("DataGrid", part, "[data-floating-bar]"),
      ),
    ]),
    ...["root", "frame", "th"].flatMap((part) =>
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
        "--osechi-color-surface-secondary",
        bothSchemes,
        componentPart("DataGrid", "td", condition),
      ),
    ),
    ...["td", "tr::after"].flatMap((part) =>
      excused(
        "edge",
        "--osechi-color-fill",
        "--osechi-color-surface-secondary",
        bothSchemes,
        componentPart("DataGrid", part, '[data-row-borders="subtle"]'),
      ),
    ),
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-surface-secondary",
      bothSchemes,
      componentPart("DataGrid", "tr::after", "default"),
    ),
    ...["td", "tr::after"].flatMap((part) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-body",
        bothSchemes,
        componentPart("DataGrid", part, "[data-floating-bar]"),
      ),
    ),
    ...excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      componentPart("DataGrid", "root", "[data-floating-bar]"),
    ),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("DataGrid", "dragHandle", "[data-floating-bar]"),
    ),
    ...["root", "filterChipLabel", "filterChipClear"].flatMap((part) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-body",
        bothSchemes,
        componentPart("DataGridFilterChip", part, "default"),
      ),
    ),
    ...[
      componentPart("DataGridFilterChip", "root", "[data-active]"),
      componentPart("DataGridFilterChip", "filterChipClear", "[data-active]"),
      componentPart(
        "DataGridFilterChip",
        "filterChipClear",
        ':not([data-disabled]):has(> [aria-expanded="true"])',
      ),
    ].flatMap((part) =>
      excused("edge", "--osechi-color-separator", "--osechi-color-surface", bothSchemes, part),
    ),
    ...[":active", ":hover"].flatMap((condition) =>
      excused(
        "edge",
        "--osechi-color-separator",
        "--osechi-color-fill",
        bothSchemes,
        componentPart("DataGridFilterChip", "filterChipClear", condition),
      ),
    ),
    ...["filterOptionCount", "filterOptionsEmpty"].flatMap((part) =>
      excused(
        "text",
        "--osechi-color-muted",
        "--osechi-color-body",
        ["light"],
        componentPart("DataGridSelectFilter", part, "default"),
      ),
    ),
    ...excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      componentPart("DataGridTextFilter", "filterOptionCount", "default"),
    ),
    ...[
      componentPart("DataGrid", "td", ":is([data-pinned], [data-pinned] > *)"),
      componentPart("DataGrid", "tr::after", "[data-pinned]"),
    ].flatMap((part) =>
      excused("edge", "--osechi-color-separator", "--osechi-color-surface", bothSchemes, part),
    ),
  ],
  labels: [stableClass("DataGrid", "headerLabel")],
  drawnOverAPart: [
    { component: "DataGrid", name: "tr", part: "tbody", shownIn: "default" },
    {
      component: "DataGridFilterChip",
      name: "filterChipOperator",
      part: "root",
      shownIn: "[data-active]",
      isText: true,
    },
  ],
};

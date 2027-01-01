import type { ToolbarToggleGroupProps } from "#/src/ToolbarToggleGroup.tsx";

/** @public */
export type ToolbarToggleGroupSingleProps = Extract<ToolbarToggleGroupProps, { type: "single" }>;

/** @public */
export type ToolbarToggleGroupMultipleProps = Extract<
  ToolbarToggleGroupProps,
  { type: "multiple" }
>;

import type { UndoButtonProps } from "@osechi/animated";

export const undoButtonSectionId = "an-action-to-take-back";

export const undoButtonNames = {
  letter: "A letter that waits before it is archived",
  invoice: "An invoice that is sent once",
  post: "A post that stays hidden until you show it again",
  rightToLeft: "An undo from right to left",
  settings: "An UndoButton under each setting",
} as const;

export const undoButtonSettings: readonly {
  readonly name: string;
  readonly given: Partial<UndoButtonProps>;
  readonly of?: "root" | "inner" | "section" | "loader";
  readonly changes: string;
}[] = [
  { name: "variant light", given: { variant: "light" }, changes: "background-color" },
  { name: "color red", given: { color: "red" }, changes: "background-color" },
  {
    name: "a pale color with autoContrast",
    given: { color: "#ffe066", autoContrast: true },
    changes: "color",
  },
  {
    name: "a gradient",
    given: { variant: "gradient", gradient: { from: "teal", to: "blue", deg: 90 } },
    changes: "background-image",
  },
  { name: "size lg", given: { size: "lg" }, changes: "height" },
  { name: "radius xs", given: { radius: "xs" }, changes: "border-top-left-radius" },
  { name: "the full width", given: { fullWidth: true }, changes: "width" },
  {
    name: "the full width, from the start",
    given: { fullWidth: true, justify: "flex-start" },
    of: "inner",
    changes: "justify-content",
  },
  { name: "a left section", given: { leftSection: "←" }, changes: "text" },
  { name: "a right section", given: { rightSection: "→" }, changes: "text" },
  { name: "loading", given: { loading: true }, changes: "data-loading" },
  {
    name: "loading with dots",
    given: { loading: true, loaderProps: { type: "dots" } },
    of: "loader",
    changes: "markup",
  },
  { name: "disabled", given: { disabled: true }, changes: "opacity" },
];

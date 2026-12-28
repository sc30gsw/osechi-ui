type ComboboxLengths = {
  readonly optionPadding: string;
  readonly chevron: string;
};

const comboboxSizes = {
  xs: { optionPadding: "0.25rem 0.5rem", chevron: "0.875rem" },
  sm: { optionPadding: "0.375rem 0.625rem", chevron: "1.125rem" },
  md: { optionPadding: "0.5rem 0.75rem", chevron: "1.25rem" },
  lg: { optionPadding: "0.625rem 1rem", chevron: "1.5rem" },
  xl: { optionPadding: "0.875rem 1.25rem", chevron: "1.75rem" },
} as const satisfies Record<string, ComboboxLengths>;

type NamedSize = keyof typeof comboboxSizes;

/** @public */
export type ComboboxSize = NamedSize | number | (string & {});

function isNamedSize(size: ComboboxSize): size is NamedSize {
  return Object.hasOwn(comboboxSizes, size);
}

export function comboboxLength(
  size: ComboboxSize | null | undefined,
  length: keyof ComboboxLengths,
): string | number | undefined {
  if (size === null || size === undefined) return undefined;
  return isNamedSize(size) ? comboboxSizes[size][length] : size;
}

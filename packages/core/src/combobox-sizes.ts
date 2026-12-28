type ComboboxLengths = {
  readonly optionPadding: string;
  readonly chevron: number;
};

const comboboxSizes = {
  xs: { optionPadding: "4px 8px", chevron: 14 },
  sm: { optionPadding: "6px 10px", chevron: 18 },
  md: { optionPadding: "8px 12px", chevron: 20 },
  lg: { optionPadding: "10px 16px", chevron: 24 },
  xl: { optionPadding: "14px 20px", chevron: 28 },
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

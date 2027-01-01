/**
 * The pattern of a `MaskInput`: a text, or a list of plain texts and of a regular expression for each slot.
 * @public
 */
export type MaskInputPattern = string | readonly (string | RegExp)[];

/**
 * What one character of the mask of a `MaskInput` stands for: `{ h: /[0-9a-f]/ }`.
 * @public
 */
export type MaskInputTokens = Readonly<Record<string, RegExp>>;

/**
 * What `modify` of a `MaskInput` can change for a raw value.
 * @public
 */
export type MaskInputFormat = {
  mask: MaskInputPattern;
  tokens?: MaskInputTokens;
  slotChar?: string | null;
};

import * as stylex from "@stylexjs/stylex";

export const variantBorder = stylex.defineConsts({
  onASurface: "0.0625rem solid var(--osechi-color-border)",
  plain: "0.0625rem solid var(--osechic-variant-border)",
  inIconGroup: "var(--ai-border-width, 0.0625rem) solid var(--osechic-variant-border)",
  whole: "var(--button-border-width, 0.0625rem) solid var(--osechic-variant-border)",
});

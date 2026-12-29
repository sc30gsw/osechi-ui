import * as stylex from "@stylexjs/stylex";

export const pressable = stylex.defineConsts({
  linkOrButton:
    ':is(:any-link, :enabled:not(fieldset, input, textarea, select, option, optgroup)):not([data-disabled], [aria-disabled="true"])',
});

import * as stylex from "@stylexjs/stylex";

const locked = '[data-disabled], [aria-disabled="true"]';

export const pressable = stylex.defineConsts({
  selectors: `:any-link:not(${locked}), :enabled:not(fieldset, input, textarea, select, option, optgroup, ${locked})`,
});

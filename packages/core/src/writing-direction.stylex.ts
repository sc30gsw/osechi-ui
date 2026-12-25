import * as stylex from "@stylexjs/stylex";

export const writingDirection = stylex.defineConsts({
  rightToLeft:
    '[dir="rtl"], [dir="rtl"] :not([dir="ltr"], [dir="rtl"] [dir="ltr"] :not([dir="rtl"] [dir="ltr"] [dir="rtl"] *))',
});

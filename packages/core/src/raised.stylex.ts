import * as stylex from "@stylexjs/stylex";

export const raised = stylex.defineConsts({
  shadow:
    "0 0 0.125rem var(--osechi-color-raised-shadow), 0 0.0625rem 0.125rem var(--osechi-color-raised-shadow), 0 0.125rem 0.25rem var(--osechi-color-raised-shadow)",
  exceptAtTheLeft:
    "polygon(-1rem -1rem, calc(100% + 1rem) -1rem, calc(100% + 1rem) calc(100% + 1rem), -1rem calc(100% + 1rem), -1rem 100%, 0.0625rem 100%, 0.0625rem 0, -1rem 0)",
  exceptAtTheRight:
    "polygon(-1rem -1rem, calc(100% + 1rem) -1rem, calc(100% + 1rem) 0, calc(100% - 0.0625rem) 0, calc(100% - 0.0625rem) 100%, calc(100% + 1rem) 100%, calc(100% + 1rem) calc(100% + 1rem), -1rem calc(100% + 1rem))",
  exceptAtTheTop:
    "polygon(-1rem -1rem, -1rem calc(100% + 1rem), calc(100% + 1rem) calc(100% + 1rem), calc(100% + 1rem) -1rem, 100% -1rem, 100% 0.0625rem, 0 0.0625rem, 0 -1rem)",
  exceptAtTheBottom:
    "polygon(-1rem -1rem, -1rem calc(100% + 1rem), 0 calc(100% + 1rem), 0 calc(100% - 0.0625rem), 100% calc(100% - 0.0625rem), 100% calc(100% + 1rem), calc(100% + 1rem) calc(100% + 1rem), calc(100% + 1rem) -1rem)",
  onlyAtTheTopAndBottom:
    "polygon(-1rem -1rem, calc(100% + 1rem) -1rem, calc(100% + 1rem) 0, calc(100% - 0.0625rem) 0, calc(100% - 0.0625rem) 100%, calc(100% + 1rem) 100%, calc(100% + 1rem) calc(100% + 1rem), -1rem calc(100% + 1rem), -1rem 100%, 0.0625rem 100%, 0.0625rem 0, -1rem 0)",
  onlyAtTheSides:
    "polygon(-1rem -1rem, -1rem calc(100% + 1rem), 0 calc(100% + 1rem), 0 calc(100% - 0.0625rem), 100% calc(100% - 0.0625rem), 100% calc(100% + 1rem), calc(100% + 1rem) calc(100% + 1rem), calc(100% + 1rem) -1rem, 100% -1rem, 100% 0.0625rem, 0 0.0625rem, 0 -1rem)",
});

import * as stylex from "@stylexjs/stylex";

export const statuses = stylex.defineConsts({
  disabledOpacity: "var(--osechi-disabled-opacity)",
});

const towardsThePointer = (scale: number) =>
  `translate(calc((var(--osechic-press-x) - 50%) * ${1000 - scale * 1000} / 1000), calc((var(--osechic-press-y) - 50%) * ${1000 - scale * 1000} / 1000)) scale(${scale})`;

export const shrinks = stylex.defineConsts({
  to93: towardsThePointer(0.93),
  to95: towardsThePointer(0.95),
  to96: towardsThePointer(0.96),
  to97: towardsThePointer(0.97),
  to98: towardsThePointer(0.98),
  to985: towardsThePointer(0.985),
});

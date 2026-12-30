import * as stylex from "@stylexjs/stylex";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { CompiledPart } from "#/src/part-sources.ts";

const styles = stylex.create({
  width: { outlineWidth: focusRing.width },
  noRing: { outlineColor: null, outlineOffset: null, outlineStyle: null, outlineWidth: null },
  noMovement: { transform: null },
});

export const noRing: CompiledPart = styles.noRing;

export const themeRings = stylex.create({
  always: { outlineStyle: { default: "none", ":focus": "solid" } },
  never: { outlineStyle: "none" },
});

export type FocusRing = "auto" | "always" | "never";

const ringKeys = Object.keys(styles.width).filter((key) => key !== "$$css");

function hasRing(part: CompiledPart): boolean {
  return ringKeys.every((key) => typeof part[key] === "string");
}

export type RingStyles = Readonly<Record<Exclude<FocusRing, "auto">, CompiledPart>> & {
  readonly ownClass?: CompiledPart;
};

function ringOf(
  { focusRing: given, focusClassName }: OsechiTheme,
  own: RingStyles | undefined,
): CompiledPart {
  if (focusClassName) return own?.ownClass ?? own?.never ?? noRing;
  return given === undefined || given === null || given === "auto"
    ? {}
    : (own ?? themeRings)[given];
}

export type Interaction = {
  readonly isPressable?: () => boolean;
  readonly ring?: "kept" | RingStyles | undefined;
};

export function withInteractionClasses(
  part: CompiledPart,
  theme: OsechiTheme,
  { isPressable, ring }: Interaction,
): { readonly look: CompiledPart; readonly classes: readonly (string | null | undefined)[] } {
  const ringed = ring !== "kept" && hasRing(part);
  const press = isPressable === undefined ? undefined : (theme.activeClassName ?? undefined);
  return {
    look: {
      ...part,
      ...(ringed ? ringOf(theme, ring) : {}),
      ...(press === undefined ? {} : styles.noMovement),
    },
    classes: [
      ringed ? theme.focusClassName : undefined,
      press !== undefined && isPressable?.() ? press : undefined,
    ],
  };
}

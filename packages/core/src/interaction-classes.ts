import * as stylex from "@stylexjs/stylex";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { CompiledPart } from "#/src/part-sources.ts";

const styles = stylex.create({
  width: { outlineWidth: focusRing.width },
  noRing: { outlineColor: null, outlineOffset: null, outlineStyle: null, outlineWidth: null },
  noMovement: { transform: null },
});

const rings = stylex.create({
  always: { outlineStyle: { default: "none", ":focus": "solid" } },
  never: { outlineStyle: "none" },
});

export type FocusRing = "auto" | "always" | "never";

const ringKeys = Object.keys(styles.width).filter((key) => key !== "$$css");

function hasRing(part: CompiledPart): boolean {
  return ringKeys.every((key) => typeof part[key] === "string");
}

function ringOf({ focusRing: given, focusClassName }: OsechiTheme): CompiledPart {
  if (focusClassName) return styles.noRing;
  return given === undefined || given === null || given === "auto" ? {} : rings[given];
}

export type Interaction = {
  readonly isPressable?: () => boolean;
  readonly keepsRing?: boolean;
};

export function withInteractionClasses(
  part: CompiledPart,
  theme: OsechiTheme,
  { isPressable, keepsRing }: Interaction,
): { readonly look: CompiledPart; readonly classes: readonly (string | null | undefined)[] } {
  const ringed = keepsRing !== true && hasRing(part);
  const press = isPressable === undefined ? undefined : (theme.activeClassName ?? undefined);
  return {
    look: {
      ...part,
      ...(ringed ? ringOf(theme) : {}),
      ...(press === undefined ? {} : styles.noMovement),
    },
    classes: [
      ringed ? theme.focusClassName : undefined,
      press !== undefined && isPressable?.() ? press : undefined,
    ],
  };
}

import * as stylex from "@stylexjs/stylex";
import type { OsechiTheme } from "#/src/create-theme.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import type { CompiledPart } from "#/src/part-sources.ts";

const styles = stylex.create({
  width: { outlineWidth: focusRing.width },
  noRing: { outlineColor: null, outlineOffset: null, outlineStyle: null, outlineWidth: null },
  ringOfAField: { outlineOffset: focusRing.flush },
  noMovement: { transform: null },
});

const rings = stylex.create({
  always: { outlineStyle: { default: "none", ":focus": "solid" } },
  never: { outlineStyle: "none" },
});

export type FocusRing = "auto" | keyof typeof rings;

function classesOf(part: CompiledPart): readonly [key: string, className: unknown][] {
  return Object.entries(part).filter(([key]) => key !== "$$css");
}

const ringKeys = classesOf(styles.width).map(([key]) => key);

function hasRing(part: CompiledPart): boolean {
  const isAField = classesOf(styles.ringOfAField).every(([key, name]) => part[key] === name);
  return !isAField && ringKeys.every((key) => typeof part[key] === "string");
}

function ringOf({ focusRing: given, focusClassName }: OsechiTheme): CompiledPart {
  if (focusClassName) return styles.noRing;
  return given === "always" || given === "never" ? rings[given] : {};
}

export function withInteractionClasses(
  part: CompiledPart,
  theme: OsechiTheme,
  isPressable: (() => boolean) | undefined,
): { readonly look: CompiledPart; readonly classes: readonly (string | null | undefined)[] } {
  const ringed = hasRing(part);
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

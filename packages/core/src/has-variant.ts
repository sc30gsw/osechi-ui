import { isGiven } from "#/src/is-given.ts";
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import type { Variables } from "#/src/variables.ts";

type Painted = { readonly color?: unknown; readonly variant?: unknown };

export function hasVariant({ component }: Variables, props: Painted): () => boolean {
  const theme = useTheme();
  return () =>
    [props, themeEntryOf(theme(), component).defaultProps].some(
      (given: Painted) => isGiven(given.color) || isGiven(given.variant),
    );
}

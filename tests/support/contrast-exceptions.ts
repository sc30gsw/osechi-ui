import { tablesIn } from "#/packages/core/spec/collected.ts";
import type { PartContrast } from "#/tests/support/contrast-parts.ts";
import { colorContrastRuleOf } from "#/tests/support/contrast-rule.ts";

export const contrastFolder = "tests/support/contrast-exceptions";

export const partContrasts = tablesIn<PartContrast>(
  contrastFolder,
  "Contrast",
  import.meta.glob<Readonly<Record<string, PartContrast>>>("./contrast-exceptions/*.ts", {
    eager: true,
  }),
);

export const colorContrastRule = colorContrastRuleOf(partContrasts.map(([, part]) => part));

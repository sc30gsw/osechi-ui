import { excused, type PartContrast, rootOf } from "#/tests/support/contrast-parts.ts";

export const typographyContrast: PartContrast = {
  textOfRules: ["blockquote", "blockquote cite", "caption"].flatMap((element) =>
    excused(
      "text",
      "--osechi-color-muted",
      "--osechi-color-body",
      ["light"],
      `${rootOf("Typography")} ${element}`,
    ),
  ),
};

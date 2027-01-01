import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
  rootOf,
  rootPart,
} from "#/tests/support/contrast-parts.ts";

const outlined = '[data-variant="outline"]';
const page = "--osechi-color-body";
const occupied =
  ':is([data-status="busy"], [data-status="do-not-disturb"], [data-status="blocked"])';
const mark = "--osechi-color-red-contrast";

const badge = (condition: string) => componentPart("PersonaPresence", rootPart, condition);

export const personaContrast: PartContrast = {
  exceptions: [
    ...excused("text", "--osechi-color-muted", page, ["light"], rootOf("PersonaText")),
    ...excused("text", "--osechi-color-muted", page, ["light"], badge(outlined)),
    ...excused("text", mark, "--osechi-color-muted", ["dark"], rootOf("PersonaPresence")),
    ...(
      [
        ["available", "--osechi-color-green-6"],
        ["away", "--osechi-color-yellow-6"],
        ["out-of-office", "--osechi-color-grape-6"],
      ] as const
    ).flatMap(([status, colour]) => [
      ...excused("text", colour, page, ["light"], badge(`${outlined}[data-status="${status}"]`)),
      ...excused(
        "text",
        mark,
        colour,
        status === "out-of-office" ? ["dark"] : bothSchemes,
        badge(`[data-status="${status}"]`),
      ),
    ]),
    ...excused("text", "--osechi-color-red-6", page, ["light"], badge(`${outlined}${occupied}`)),
    ...excused("text", mark, "--osechi-color-red-6", bothSchemes, badge(occupied)),
  ],
};

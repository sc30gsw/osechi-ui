import { contrastShade, paletteToken } from "#/packages/core/src/color-table.ts";
import { stableClass } from "#/packages/core/src/stable-class.ts";
import {
  bothSchemes,
  componentPart,
  excused,
  type PartContrast,
} from "#/tests/support/contrast-parts.ts";

const chosenDay = componentPart("MiniCalendar", "day", "[data-selected]");
const chosenText = paletteToken("primary", contrastShade);

export const miniCalendarContrast: PartContrast = {
  exceptions: [
    ...excused("text", chosenText, paletteToken("primary", "6"), bothSchemes, chosenDay),
    ...[":hover", ":active"].flatMap((pointed) =>
      excused(
        "text",
        chosenText,
        paletteToken("primary", "7"),
        bothSchemes,
        `${chosenDay}${pointed}:not(:disabled, [data-disabled])`,
      ),
    ),
  ],
  labels: [stableClass("MiniCalendar", "dayMonth"), stableClass("MiniCalendar", "dayNumber")],
};

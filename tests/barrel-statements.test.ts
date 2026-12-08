import { expect, test } from "vite-plus/test";
import { joinWrappedExports } from "#/scripts/barrel-statements.ts";

test(
  "a statement the formatter wrapped joins to the one-line shape of the barrel rule",
  { tags: ["rule:component-rendered-app-source"] },
  () => {
    const wrapped = [
      "export {",
      "  ColorSchemeIndicatorItem,",
      "  type ColorSchemeIndicatorItemProps,",
      '} from "#/src/ColorSchemeIndicatorItem.tsx";',
    ].join("\n");

    expect(joinWrappedExports(wrapped)).toBe(
      'export { ColorSchemeIndicatorItem, type ColorSchemeIndicatorItemProps } from "#/src/ColorSchemeIndicatorItem.tsx";',
    );
  },
);

test(
  "a statement on one line stays as it is",
  { tags: ["rule:component-rendered-app-source"] },
  () => {
    const line = 'export { Button, type ButtonProps } from "#/src/Button.tsx";';

    expect(joinWrappedExports(line)).toBe(line);
  },
);

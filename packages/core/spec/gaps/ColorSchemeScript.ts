import type { Gaps } from "#/spec/gaps.ts";

export const colorSchemeScriptGaps = {
  parity: {
    "ColorSchemeScript 2": "data-osechi-script on the script",
    "ColorSchemeScript 4": 'osechiHtmlProps, which gives <html> data-osechi-color-scheme="light"',
  },
} as const satisfies Gaps;

type Parity = (typeof colorSchemeScriptGaps)["parity"];

declare module "#/spec/gaps.ts" {
  interface ParityGapItems extends Parity {}
}

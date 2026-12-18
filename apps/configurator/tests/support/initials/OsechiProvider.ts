import { createTheme } from "@osechi/core";
import type { Values } from "#/src/spec.ts";

export const OsechiProvider = {
  theme: createTheme({ spacing: { md: "3rem" } }),
  cssVariablesSelector: "[data-osechi-provider-demo]",
} satisfies Values;

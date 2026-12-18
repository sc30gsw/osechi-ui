import { createTheme } from "@osechi/core";

export const OsechiProvider = {
  theme: createTheme({ spacing: { md: "3rem" } }),
  cssVariablesSelector: "[data-osechi-provider-demo]",
};

import { bothSchemes, excused, rootOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

export const appShellContrast: PartContrast = {
  exceptions: (
    ["AppShellAside", "AppShellFooter", "AppShellHeader", "AppShellNavbar"] as const
  ).flatMap((section) =>
    excused(
      "edge",
      "--osechi-color-separator",
      "--osechi-color-body",
      bothSchemes,
      rootOf(section),
    ),
  ),
};

import { bothSchemes, excused, rootOf, type PartContrast } from "#/tests/support/contrast-parts.ts";

const edges = [
  rootOf("AppShellAside"),
  rootOf("AppShellFooter"),
  rootOf("AppShellHeader"),
  rootOf("AppShellNavbar"),
];

export const appShellContrast: PartContrast = {
  exceptions: edges.flatMap((edge) =>
    excused("edge", "--osechi-color-separator", "--osechi-color-body", bothSchemes, edge),
  ),
};

import { appShellSpec } from "#/spec/AppShell.ts";
import { appShellLook } from "#/spec/look/AppShell.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const appShellRows = {
  AppShell: { function: { written: appShellSpec }, look: { written: appShellLook } },
  AppShellAside: { coveredBy: "AppShell" },
  AppShellFooter: { coveredBy: "AppShell" },
  AppShellHeader: { coveredBy: "AppShell" },
  AppShellMain: { coveredBy: "AppShell" },
  AppShellNavbar: { coveredBy: "AppShell" },
  AppShellSection: { coveredBy: "AppShell" },
} as const satisfies RegistryRows;

type Own = typeof appShellRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}

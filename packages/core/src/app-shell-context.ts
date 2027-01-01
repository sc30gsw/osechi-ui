import { createContext } from "solid-js";
import type { AppShellPlacing } from "#/src/app-shell-places.ts";
import type { BoxMod } from "#/src/box-mod.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ResizeBoard } from "#/src/create-app-shell-resize.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type AppShellCarriedPart = "aside" | "footer" | "header" | "main" | "navbar" | "section";

export type AppShellContextValue = {
  readonly carried: Carrier<AppShellCarriedPart>;
  readonly disabled: () => boolean;
  readonly placing: () => AppShellPlacing;
  readonly look: (withBorder: boolean | undefined) => BoxMod;
  readonly board: () => ResizeBoard | undefined;
  readonly part: (name: "resizeHandle") => object;
};

export const AppShellContext = createContext<AppShellContextValue | null>(null);

export const useAppShell = requiredContext(AppShellContext, "AppShell");

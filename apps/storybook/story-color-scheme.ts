import type { OsechiComputedColorScheme } from "@osechi/core";

declare module "vite-plus/test" {
  interface ProvidedContext {
    storyColorScheme: OsechiComputedColorScheme;
  }
  interface TaskMeta {
    colorSchemeAtTheEnd?: string;
  }
}

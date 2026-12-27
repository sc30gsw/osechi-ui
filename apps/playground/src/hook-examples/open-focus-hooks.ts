import { ClickOutsideExample } from "#/src/hook-examples/ClickOutsideExample.tsx";
import { CollapseExample } from "#/src/hook-examples/CollapseExample.tsx";
import { FocusReturnExample } from "#/src/hook-examples/FocusReturnExample.tsx";
import { FocusTrapExample } from "#/src/hook-examples/FocusTrapExample.tsx";
import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { HorizontalCollapseExample } from "#/src/hook-examples/HorizontalCollapseExample.tsx";
import { HoverExample } from "#/src/hook-examples/HoverExample.tsx";

export const openFocusHooks = {
  createCollapse: CollapseExample,
  createHorizontalCollapse: HorizontalCollapseExample,
  createClickOutside: ClickOutsideExample,
  createFocusTrap: FocusTrapExample,
  createFocusReturn: FocusReturnExample,
  createHover: HoverExample,
} satisfies HookExampleSet;

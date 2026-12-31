import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { DocumentVisibilityExample } from "#/src/hook-examples/DocumentVisibilityExample.tsx";
import { EnvExample } from "#/src/hook-examples/EnvExample.tsx";
import { HotkeysExample } from "#/src/hook-examples/HotkeysExample.tsx";
import { MutationObserverExample } from "#/src/hook-examples/MutationObserverExample.tsx";
import { MutationObserverTargetExample } from "#/src/hook-examples/MutationObserverTargetExample.tsx";
import { PageLeaveExample } from "#/src/hook-examples/PageLeaveExample.tsx";
import { TextSelectionExample } from "#/src/hook-examples/TextSelectionExample.tsx";
import { WindowEventExample } from "#/src/hook-examples/WindowEventExample.tsx";

export const pageInputHooks = {
  createHotkeys: HotkeysExample,
  createWindowEvent: WindowEventExample,
  createDocumentVisibility: DocumentVisibilityExample,
  createPageLeave: PageLeaveExample,
  createTextSelection: TextSelectionExample,
  createMutationObserver: MutationObserverExample,
  createMutationObserverTarget: MutationObserverTargetExample,
  createEnv: EnvExample,
} satisfies HookExampleSet;

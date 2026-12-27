import { CountdownExample } from "#/src/hook-examples/CountdownExample.tsx";
import { FloatingWindowExample } from "#/src/hook-examples/FloatingWindowExample.tsx";
import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { ScrollSpyExample } from "#/src/hook-examples/ScrollSpyExample.tsx";

export const windowTimeHooks = {
  createCountdown: CountdownExample,
  createFloatingWindow: FloatingWindowExample,
  createScrollSpy: ScrollSpyExample,
} satisfies HookExampleSet;

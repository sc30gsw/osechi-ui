import { HookExamples } from "#/src/hook-examples/HookExamples.tsx";
import { openFocusHooks } from "#/src/hook-examples/open-focus-hooks.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function OpenFocusHooksSection() {
  return (
    <section id="open-focus-hooks" aria-labelledby="open-focus-hooks-heading">
      <h2 id="open-focus-hooks-heading">Open and focus hooks</h2>
      <HookExamples of={openFocusHooks} />
    </section>
  );
}

placeOnPage(OpenFocusHooksSection, 393);

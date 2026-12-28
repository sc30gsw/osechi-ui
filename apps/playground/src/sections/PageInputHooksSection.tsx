import { HookExamples } from "#/src/hook-examples/HookExamples.tsx";
import { pageInputHooks } from "#/src/hook-examples/page-input-hooks.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function PageInputHooksSection() {
  return (
    <section id="page-input-hooks" aria-labelledby="page-input-hooks-heading">
      <h2 id="page-input-hooks-heading">Page and input hooks</h2>
      <HookExamples of={pageInputHooks} />
    </section>
  );
}

placeOnPage(PageInputHooksSection, 395);

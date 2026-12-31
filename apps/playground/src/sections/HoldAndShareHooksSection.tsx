import { HookExamples } from "#/src/hook-examples/HookExamples.tsx";
import { holdAndShareHooks } from "#/src/hook-examples/hold-and-share-hooks.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function HoldAndShareHooksSection() {
  return (
    <section id="hold-and-share-hooks" aria-labelledby="hold-and-share-hooks-heading">
      <h2 id="hold-and-share-hooks-heading">Hold and share hooks</h2>
      <HookExamples of={holdAndShareHooks} />
    </section>
  );
}

placeOnPage(HoldAndShareHooksSection, 393);

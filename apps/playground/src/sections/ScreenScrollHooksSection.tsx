import { HookExamples } from "#/src/hook-examples/HookExamples.tsx";
import { screenScrollHooks } from "#/src/hook-examples/screen-scroll-hooks.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ScreenScrollHooksSection() {
  return (
    <section id="screen-scroll-hooks" aria-labelledby="screen-scroll-hooks-heading">
      <h2 id="screen-scroll-hooks-heading">Screen and scroll hooks</h2>
      <HookExamples of={screenScrollHooks} />
    </section>
  );
}

placeOnPage(ScreenScrollHooksSection, 394);

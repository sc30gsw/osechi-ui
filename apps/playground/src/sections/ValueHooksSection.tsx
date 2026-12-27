import { HookExamples } from "#/src/hook-examples/HookExamples.tsx";
import { valueHooks } from "#/src/hook-examples/value-hooks.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ValueHooksSection() {
  return (
    <section id="value-hooks" aria-labelledby="value-hooks-heading">
      <h2 id="value-hooks-heading">Value and state hooks</h2>
      <HookExamples of={valueHooks} />
    </section>
  );
}

placeOnPage(ValueHooksSection, 392);

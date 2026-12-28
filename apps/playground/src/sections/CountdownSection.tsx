import { CountdownExample } from "#/src/hook-examples/CountdownExample.tsx";
import { placeOnPage } from "#/src/section-order.ts";

export function CountdownSection() {
  return (
    <section id="countdown" aria-labelledby="countdown-heading">
      <h2 id="countdown-heading">Countdown</h2>
      <CountdownExample />
    </section>
  );
}

placeOnPage(CountdownSection, 405);

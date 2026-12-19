import { UnstyledButton } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function UnstyledButtonSection() {
  const [clicks, setClicks] = createSignal(0);
  return (
    <section id="unstyled-button" aria-label="UnstyledButton">
      <h2>UnstyledButton</h2>
      <UnstyledButton
        ref={refOf("UnstyledButton")}
        data-testid="unstyled-button-default"
        onClick={() => setClicks((count) => count + 1)}
      >
        Count action ({clicks()})
      </UnstyledButton>
      <UnstyledButton component="a" href="#unstyled-button" data-testid="unstyled-button-link">
        Unstyled link
      </UnstyledButton>
    </section>
  );
}

placeOnPage(UnstyledButtonSection, 30);

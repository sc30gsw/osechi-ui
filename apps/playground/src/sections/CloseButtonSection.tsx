import { CloseButton, CloseIcon } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["Larger close icon"] as const;

export function CloseButtonSection() {
  const [closed, setClosed] = createSignal(0);
  const countAClose = () => setClosed((count) => count + 1);
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);

  return (
    <section id="close-button" aria-label="CloseButton">
      <h2>CloseButton</h2>
      <CloseButton
        ref={refOf("CloseButton")}
        data-testid="close-button-default"
        aria-label="Dismiss notification"
        onClick={countAClose}
      />
      <CloseButton
        data-testid="close-button-transparent"
        variant="transparent"
        size="lg"
        iconSize={20}
        aria-label="Dismiss transparent"
      />
      <CloseButton
        data-testid="close-button-disabled"
        disabled
        aria-label="Dismiss disabled"
        onClick={countAClose}
      />
      <CloseButton
        data-testid="close-button-half-icon"
        size="xl"
        iconSize="50%"
        aria-label="Dismiss with a half-size icon"
      />
      <CloseButton
        data-testid="close-button-em-icon"
        size="xl"
        iconSize="2em"
        aria-label="Dismiss with a 2em icon"
      />
      <output data-testid="close-button-count">{closed()}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <p data-testid="close-icon-text">
        <CloseIcon size={has("Larger close icon") ? "2em" : "1em"} /> Closed
      </p>
    </section>
  );
}

placeOnPage(CloseButtonSection, 40);

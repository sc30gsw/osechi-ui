import { UnstyledButton } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { unstyledButtonSectionId } from "#/src/sections/unstyled-button-setups.ts";

export function UnstyledButtonSection() {
  const [clicks, setClicks] = createSignal(0);
  const [submits, setSubmits] = createSignal(0);
  return (
    <section id={unstyledButtonSectionId} aria-label="UnstyledButton">
      <h2>UnstyledButton</h2>
      <UnstyledButton
        ref={refOf("UnstyledButton")}
        data-testid="unstyled-button-default"
        onClick={() => setClicks((count) => count + 1)}
      >
        Count action ({clicks()})
      </UnstyledButton>
      <UnstyledButton
        component="a"
        href={`#${unstyledButtonSectionId}`}
        data-testid="unstyled-button-link"
      >
        Unstyled link
      </UnstyledButton>
      <p>
        <strong>
          <em>
            Bold italic text with{" "}
            <UnstyledButton data-testid="unstyled-button-in-text">a button in it</UnstyledButton>
          </em>
        </strong>
      </p>
      <UnstyledButton
        component="a"
        href={`#${unstyledButtonSectionId}`}
        display="block"
        w={200}
        p="md"
        bg="var(--osechi-color-default-hover)"
        data-testid="unstyled-button-padded-link"
      >
        200px wide link
      </UnstyledButton>
      <form
        aria-label="UnstyledButton form"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <UnstyledButton>Leave the form</UnstyledButton>{" "}
        <UnstyledButton type="submit">Submit the form</UnstyledButton>{" "}
        <output data-testid="unstyled-button-submits">Submits: {submits()}</output>
      </form>
      <code>{UnstyledButton.classes.root}</code>
    </section>
  );
}

placeOnPage(UnstyledButtonSection, 30);

import { createSignal } from "solid-js";
import { Accordion, Button } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function ChangingPropsSection() {
  const [emphasised, setEmphasised] = createSignal(false);

  return (
    <>
      <Button
        class={{ danger: emphasised() }}
        aria-pressed={emphasised() ? "true" : "false"}
        onClick={() => setEmphasised((current) => !current)}
      >
        Emphasise
      </Button>
      <Accordion
        data-testid="follows"
        class={{ outlined: emphasised() }}
        classes={{ control: { danger: emphasised() } }}
      >
        <Accordion.Item value="follows" ref={refOf("AccordionItem")}>
          <Accordion.Control
            ref={refOf("AccordionControl")}
            chevron={<Accordion.Chevron ref={refOf("AccordionChevron")} />}
          >
            Follows
          </Accordion.Control>
          <Accordion.Panel ref={refOf("AccordionPanel")}>
            Follows the Emphasise button
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </>
  );
}

placeOnPage(ChangingPropsSection, 70);

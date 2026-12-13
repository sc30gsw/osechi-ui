import { Accordion, type AccordionProps } from "@osechi/core";

export function Demo(props: AccordionProps) {
  return (
    <Accordion {...props}>
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Orders ship within two working days.</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="returns">
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Return any item within thirty days.</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value="warranty">
        <Accordion.Control>Warranty</Accordion.Control>
        <Accordion.Panel>Every item carries a two-year warranty.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

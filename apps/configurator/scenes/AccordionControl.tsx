import { Accordion, type AccordionControlProps } from "@osechi/core";

export function Demo(props: AccordionControlProps) {
  return (
    <Accordion defaultValue="shipping">
      <Accordion.Item value="shipping">
        <Accordion.Control {...props}>Shipping</Accordion.Control>
        <Accordion.Panel>Orders ship within two working days.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

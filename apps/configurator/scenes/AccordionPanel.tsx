import { Accordion, type AccordionPanelProps } from "@osechi/core";

export function Demo(props: AccordionPanelProps) {
  return (
    <Accordion defaultValue="shipping">
      <Accordion.Item value="shipping">
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel {...props}>Orders ship within two working days.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

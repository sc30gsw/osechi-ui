import { Accordion, type AccordionItemProps } from "@osechi/core";

export function Demo(props: AccordionItemProps) {
  return (
    <Accordion defaultValue={props.value}>
      <Accordion.Item {...props}>
        <Accordion.Control>Shipping</Accordion.Control>
        <Accordion.Panel>Orders ship within two working days.</Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item value={`${props.value}-returns`}>
        <Accordion.Control>Returns</Accordion.Control>
        <Accordion.Panel>Return any item within thirty days.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

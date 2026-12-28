import { Button, Indicator, type IndicatorProps } from "@osechi/core";

export function Demo(props: IndicatorProps) {
  return (
    <Indicator {...props}>
      <Button variant="default">Inbox</Button>
    </Indicator>
  );
}

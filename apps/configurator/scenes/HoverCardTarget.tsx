import { Button, HoverCard, type HoverCardTargetProps } from "@osechi/core";

export function Demo(props: HoverCardTargetProps) {
  return (
    <HoverCard>
      <HoverCard.Target {...props}>
        <Button variant="default">Hana Sato</Button>
      </HoverCard.Target>
      <HoverCard.Dropdown>Designs the calendar</HoverCard.Dropdown>
    </HoverCard>
  );
}

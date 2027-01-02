import { Button, HoverCard, type HoverCardDropdownProps } from "@osechi/core";

export function Demo(props: HoverCardDropdownProps) {
  return (
    <HoverCard keepMounted withArrow>
      <HoverCard.Target>
        <Button variant="default">Hana Sato</Button>
      </HoverCard.Target>
      <HoverCard.Dropdown {...props}>Designs the calendar</HoverCard.Dropdown>
    </HoverCard>
  );
}

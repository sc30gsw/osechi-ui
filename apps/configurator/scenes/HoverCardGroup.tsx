import { Button, HoverCard, type HoverCardGroupProps } from "@osechi/core";

export function Demo(props: HoverCardGroupProps) {
  return (
    <HoverCard.Group {...props}>
      <HoverCard>
        <HoverCard.Target>
          <Button variant="default">Hana</Button>
        </HoverCard.Target>
        <HoverCard.Dropdown>Designs the calendar</HoverCard.Dropdown>
      </HoverCard>
      <HoverCard>
        <HoverCard.Target>
          <Button variant="default">Ren</Button>
        </HoverCard.Target>
        <HoverCard.Dropdown>Writes the guides</HoverCard.Dropdown>
      </HoverCard>
    </HoverCard.Group>
  );
}

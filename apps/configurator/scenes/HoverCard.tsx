import { Button, HoverCard, type HoverCardProps, Link, Text } from "@osechi/core";

export function Demo(props: HoverCardProps) {
  return (
    <HoverCard {...props}>
      <HoverCard.Target>
        <Button variant="default">Hana Sato</Button>
      </HoverCard.Target>
      <HoverCard.Dropdown>
        <Text>Designs the calendar</Text>
        <Link href="#work">See her work</Link>
      </HoverCard.Dropdown>
    </HoverCard>
  );
}

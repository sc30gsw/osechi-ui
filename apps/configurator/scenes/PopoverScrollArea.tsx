import { Button, Popover, type PopoverScrollAreaProps, Stack } from "@osechi/core";

export function Demo(props: PopoverScrollAreaProps) {
  return (
    <Popover defaultOpened>
      <Popover.Target>
        <Button>Show releases</Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Popover.ScrollArea {...props}>
          <Stack gap="xs">
            <div>1.6.0: Scroll areas fade the edge that hides more.</div>
            <div>1.5.0: Skeletons stand still under reduced motion.</div>
            <div>1.4.0: Cards carry their sections to the border.</div>
            <div>1.3.0: Dividers take a label at either end.</div>
            <div>1.2.0: Badges come in seven variants and five sizes.</div>
            <div>1.1.0: Titles balance their lines.</div>
            <div>1.0.0: The first release.</div>
          </Stack>
        </Popover.ScrollArea>
      </Popover.Dropdown>
    </Popover>
  );
}

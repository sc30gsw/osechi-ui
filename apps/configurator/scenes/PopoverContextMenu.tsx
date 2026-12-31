import { Box, Button, Popover, type PopoverContextMenuProps } from "@osechi/core";

export function Demo(props: PopoverContextMenuProps) {
  return (
    <Popover>
      <Popover.ContextMenu {...props}>
        <Box bd="1px dashed" p="xl">
          Right-click here, or hold a finger
        </Box>
      </Popover.ContextMenu>
      <Popover.Dropdown aria-label="Actions">
        <Button variant="subtle">Rename</Button>
      </Popover.Dropdown>
    </Popover>
  );
}

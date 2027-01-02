import { Box, FloatingWindow, type FloatingWindowResizeHandleProps } from "@osechi/core";

export function Demo(props: FloatingWindowResizeHandleProps) {
  return (
    <Box h={240} w="100%">
      <FloatingWindow
        aria-label="Notes"
        withinPortal={false}
        p="md"
        dimensions={{ initialWidth: 240, minWidth: 160, maxWidth: 320, initialHeight: 120 }}
      >
        Drag the corner to resize
        <FloatingWindow.ResizeHandle {...props} />
      </FloatingWindow>
    </Box>
  );
}

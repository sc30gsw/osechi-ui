import { Box, FloatingWindow, type FloatingWindowProps } from "@osechi/core";

export function Demo(props: FloatingWindowProps) {
  return (
    <Box h={240} w="100%">
      <FloatingWindow {...props}>
        Drag this window, or press an arrow key
        <FloatingWindow.ResizeHandle />
      </FloatingWindow>
    </Box>
  );
}

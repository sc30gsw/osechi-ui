import { Box, Progress, type ProgressProps } from "@osechi/core";

export function Demo(props: ProgressProps) {
  return (
    <Box
      display={props.orientation === "vertical" ? "flex" : "block"}
      h={props.orientation === "vertical" ? "10rem" : undefined}
      w="100%"
    >
      <Progress {...props} />
    </Box>
  );
}

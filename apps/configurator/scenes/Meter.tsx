import { Box, Meter, type MeterProps } from "@osechi/core";

export function Demo(props: MeterProps) {
  return (
    <Box w="100%" maw={360}>
      <Meter {...props} />
    </Box>
  );
}

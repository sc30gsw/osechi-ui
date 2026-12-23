import { Box, Paper, type PaperProps } from "@osechi/core";

export function Demo(props: PaperProps) {
  return (
    <Box bg="var(--osechi-color-body)" p="xl" w="100%">
      <Paper p="md" {...props}>
        Your order is on its way.
      </Paper>
    </Box>
  );
}

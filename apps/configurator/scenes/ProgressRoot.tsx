import { Box, Progress, type ProgressRootProps } from "@osechi/core";

export function Demo(props: ProgressRootProps) {
  return (
    <Box display="grid" mih="10rem" w="100%">
      <Progress.Root {...props}>
        <Progress.Section value={35} aria-label="Documents">
          <Progress.Label>Documents</Progress.Label>
        </Progress.Section>
        <Progress.Section value={25} color="yellow" aria-label="Photos">
          <Progress.Label>Photos</Progress.Label>
        </Progress.Section>
      </Progress.Root>
    </Box>
  );
}

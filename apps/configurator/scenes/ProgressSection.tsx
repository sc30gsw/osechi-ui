import { Progress, type ProgressSectionProps } from "@osechi/core";

export function Demo(props: ProgressSectionProps) {
  return (
    <Progress.Root w="100%" size="xl">
      <Progress.Section {...props} />
    </Progress.Root>
  );
}

import { Progress, type ProgressLabelProps } from "@osechi/core";

export function Demo(props: ProgressLabelProps) {
  return (
    <Progress.Root w="100%" size="xl">
      <Progress.Section value={40} aria-label="Documents">
        <Progress.Label {...props} />
      </Progress.Section>
    </Progress.Root>
  );
}

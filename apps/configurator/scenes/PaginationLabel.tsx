import { Group, Pagination, type PaginationLabelProps } from "@osechi/core";

export function Demo(props: PaginationLabelProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} layout="responsive" w={320} aria-label="Results">
      <Group gap={4}>
        <Pagination.Label {...props} />
      </Group>
    </Pagination.Root>
  );
}

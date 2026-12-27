import { Group, Pagination, type PaginationFirstProps } from "@osechi/core";

export function Demo(props: PaginationFirstProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.First {...props} />
      </Group>
    </Pagination.Root>
  );
}

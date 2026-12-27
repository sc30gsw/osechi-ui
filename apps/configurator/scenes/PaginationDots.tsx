import { Group, Pagination, type PaginationDotsProps } from "@osechi/core";

export function Demo(props: PaginationDotsProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Dots {...props} />
      </Group>
    </Pagination.Root>
  );
}

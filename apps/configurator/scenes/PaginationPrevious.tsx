import { Group, Pagination, type PaginationPreviousProps } from "@osechi/core";

export function Demo(props: PaginationPreviousProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Previous {...props} />
      </Group>
    </Pagination.Root>
  );
}

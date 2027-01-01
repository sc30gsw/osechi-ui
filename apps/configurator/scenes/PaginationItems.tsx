import { Group, Pagination, type PaginationItemsProps } from "@osechi/core";

export function Demo(props: PaginationItemsProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Items {...props} />
      </Group>
    </Pagination.Root>
  );
}

import { Group, Pagination, type PaginationNextProps } from "@osechi/core";

export function Demo(props: PaginationNextProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Next {...props} />
      </Group>
    </Pagination.Root>
  );
}

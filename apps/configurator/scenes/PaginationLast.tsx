import { Group, Pagination, type PaginationLastProps } from "@osechi/core";

export function Demo(props: PaginationLastProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Last {...props} />
      </Group>
    </Pagination.Root>
  );
}

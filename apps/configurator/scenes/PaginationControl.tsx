import { Group, Pagination, type PaginationControlProps } from "@osechi/core";

export function Demo(props: PaginationControlProps) {
  return (
    <Pagination.Root total={10} defaultValue={5} aria-label="Results">
      <Group gap={4}>
        <Pagination.Control {...props}>7</Pagination.Control>
      </Group>
    </Pagination.Root>
  );
}

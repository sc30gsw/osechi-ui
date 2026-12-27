import { Group, Pagination, type PaginationRootProps } from "@osechi/core";

export function Demo(props: PaginationRootProps) {
  return (
    <Pagination.Root {...props}>
      <Group gap={4}>
        <Pagination.First />
        <Pagination.Previous />
        <Pagination.Items />
        <Pagination.Label />
        <Pagination.Next />
        <Pagination.Last />
      </Group>
    </Pagination.Root>
  );
}

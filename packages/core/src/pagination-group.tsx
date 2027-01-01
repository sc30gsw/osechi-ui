import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Group, type GroupProps } from "#/src/Group.tsx";
import { paginationLook } from "#/src/pagination-look.stylex.ts";
import { compiledClass } from "#/src/part-sources.ts";

const look = stylex.create({
  group: {
    rowGap: {
      default: null,
      [paginationLook.onATouchScreen]: `max(var(--group-gap), calc(${paginationLook.fingerSize} - var(--pagination-control-size, ${paginationLook.fingerSize})))`,
    },
  },
});

export function PaginationGroup(props: {
  readonly gap: GroupProps["gap"];
  readonly children: JSX.Element;
}): JSX.Element {
  return (
    <Group gap={props.gap} class={compiledClass(look.group)}>
      {props.children}
    </Group>
  );
}

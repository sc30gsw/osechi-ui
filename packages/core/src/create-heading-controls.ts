import { createScrollSpy } from "@osechi/primitives";
import { type Accessor, createMemo, mapArray, merge } from "solid-js";
import { shownHeadings } from "#/src/table-of-contents-states.ts";
import type {
  InitialTableOfContentsData,
  TableOfContentsControlProps,
  TableOfContentsGetControlPropsPayload,
  TableOfContentsScrollSpyOptions,
} from "#/src/table-of-contents-types.ts";

type Given = {
  readonly scrollSpyOptions?: TableOfContentsScrollSpyOptions;
  readonly initialData?: readonly InitialTableOfContentsData[];
  readonly getControlProps?: (
    payload: TableOfContentsGetControlPropsPayload,
  ) => TableOfContentsControlProps;
};

type HeadingControl = {
  readonly isActive: Accessor<boolean>;
  readonly depth: () => number;
  readonly given: Accessor<TableOfContentsControlProps>;
};

const showsItsHeading: NonNullable<Given["getControlProps"]> = ({ data }) => ({
  children: data.value,
  onClick: () => data.getNode()?.scrollIntoView(),
});

export function createHeadingControls(props: Given): {
  readonly controls: Accessor<readonly HeadingControl[]>;
  readonly reinitialize: () => void;
} {
  const spy = createScrollSpy(merge(() => props.scrollSpyOptions));
  const headings = createMemo(() =>
    shownHeadings({
      initial: props.initialData ?? [],
      read: spy.initialized() ? spy.data() : undefined,
    }),
  );
  const controls = mapArray(
    headings,
    (heading, index): HeadingControl => {
      const isActive = createMemo(() => spy.active() === index());
      const given = createMemo(() =>
        (props.getControlProps ?? showsItsHeading)({
          get active() {
            return isActive();
          },
          get data() {
            return heading().data;
          },
        }),
      );
      return { isActive, given, depth: () => heading().data.depth };
    },
    { keyed: ({ key }) => key },
  );
  return { controls, reinitialize: spy.reinitialize };
}

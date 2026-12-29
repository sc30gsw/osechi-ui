import { createScrollSpy } from "@osechi/primitives";
import { type Accessor, createMemo, mapArray, merge } from "solid-js";
import { headingsAtPlaces, shownHeadings } from "#/src/table-of-contents-states.ts";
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
  ) => TableOfContentsControlProps | undefined;
};

type HeadingControl = {
  readonly isActive: Accessor<boolean>;
  readonly depth: () => number;
  readonly given: Accessor<TableOfContentsControlProps>;
};

const showsItsHeading = ({
  data,
}: TableOfContentsGetControlPropsPayload): TableOfContentsControlProps => ({
  children: data.value,
  onClick: () => data.getNode()?.scrollIntoView(),
});

export function createHeadingControls(props: Given): {
  readonly controls: Accessor<readonly HeadingControl[]>;
  readonly reinitialize: () => void;
} {
  const spy = createScrollSpy(merge(() => props.scrollSpyOptions));
  const initial = () => props.initialData ?? [];
  const joined = createMemo<ReturnType<typeof headingsAtPlaces> | undefined>(
    (before) => before ?? (spy.initialized() ? headingsAtPlaces(initial(), spy.data()) : undefined),
  );
  const headings = createMemo(() => {
    const places = joined();
    return shownHeadings({
      initial: initial(),
      read: places && { headings: spy.data(), joined: places },
    });
  });
  const controls = mapArray(
    headings,
    (heading, index): HeadingControl => {
      const isActive = createMemo(() => spy.active() === index());
      const payload: TableOfContentsGetControlPropsPayload = {
        get active() {
          return isActive();
        },
        get data() {
          return heading().data;
        },
      };
      const given = createMemo(() => props.getControlProps?.(payload) ?? showsItsHeading(payload));
      return { isActive, given, depth: () => heading().data.depth };
    },
    { keyed: ({ key }) => key },
  );
  return { controls, reinitialize: spy.reinitialize };
}

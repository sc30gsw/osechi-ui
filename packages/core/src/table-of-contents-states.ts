type InitialHeading = {
  readonly depth: number;
  readonly value: string;
  readonly id?: string;
};

type ReadHeading = InitialHeading & { readonly getNode: () => HTMLElement };

type ShownHeading = {
  readonly key: string | number;
  readonly data: InitialHeading & { readonly getNode: () => HTMLElement | undefined };
};

type Headings = {
  readonly initial: readonly InitialHeading[];
  readonly read?: {
    readonly headings: readonly ReadHeading[];
    readonly joined: ReadonlyMap<string | undefined, number>;
  };
};

const nowhere = () => undefined;

export function headingsAtPlaces(
  initial: readonly InitialHeading[],
  readFirst: readonly ReadHeading[],
): ReadonlyMap<string | undefined, number> {
  const named = new Set(initial.map(({ id }) => id));
  return new Map(
    initial.flatMap((heading, place) => {
      const id = readFirst[place]?.id;
      return heading.id !== undefined || named.has(id) ? [] : [[id, place]];
    }),
  );
}

export function shownHeadings({ initial, read }: Headings): readonly ShownHeading[] {
  return (read?.headings ?? initial).map((heading, index) => ({
    key: read?.joined.get(heading.id) ?? heading.id ?? index,
    data: { getNode: nowhere, ...heading },
  }));
}

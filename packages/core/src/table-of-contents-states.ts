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
    readonly joined: ReadonlyMap<string, number>;
  };
};

const nowhere = () => undefined;

export function headingsAtPlaces(
  initial: readonly InitialHeading[],
  readFirst: readonly ReadHeading[],
): ReadonlyMap<string, number> {
  const named = new Set(initial.map(({ id }) => id));
  return new Map(
    initial.flatMap((heading, place) => {
      const id = readFirst[place]?.id;
      return heading.id !== undefined || id === undefined || named.has(id) ? [] : [[id, place]];
    }),
  );
}

export function shownHeadings({ initial, read }: Headings): readonly ShownHeading[] {
  const joinedPlace = (id?: string) => (id === undefined ? undefined : read?.joined.get(id));
  return (read?.headings ?? initial).map((heading, index) => ({
    key: joinedPlace(heading.id) ?? heading.id ?? index,
    data: { getNode: nowhere, ...heading },
  }));
}

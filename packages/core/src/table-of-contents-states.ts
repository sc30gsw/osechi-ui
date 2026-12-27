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
  readonly read: readonly ReadHeading[] | undefined;
};

const nowhere = () => undefined;

export function shownHeadings({ initial, read }: Headings): readonly ShownHeading[] {
  const isKeptByPlace = (index: number) =>
    index < initial.length && initial[index].id === undefined;
  return (read ?? initial).map((heading, index) => ({
    key: isKeptByPlace(index) ? index : (heading.id ?? index),
    data: { getNode: nowhere, ...heading },
  }));
}

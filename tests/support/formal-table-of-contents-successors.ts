import { headingsAtPlaces, shownHeadings } from "#/packages/core/src/table-of-contents-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "TableOfContents";
const everyHeading = ["a", "b"];
const nowhere = "nothing";

const listIn = (value: TlaValue) =>
  Array.isArray(value) ? value.map((heading) => stringIn(heading, where)) : [];

const positionOf = (heading: string) => everyHeading.indexOf(heading);

function initialOf(vars: Vars) {
  const given = stringIn(vars.initial, where);
  return given === "none"
    ? []
    : everyHeading.map((value) => ({ depth: 2, value, ...(given === "named" && { id: value }) }));
}

function nodeOf(heading: string, at: number, page: readonly string[]): string | undefined {
  return page.includes(heading) ? heading : page[at];
}

function nearestIn(list: readonly string[], page: readonly string[], top: number): number {
  const distances = list.map((heading, at) => {
    const node = nodeOf(heading, at, page);
    return node === undefined ? 0 : Math.abs(positionOf(node) - top);
  });
  return distances.lastIndexOf(Math.min(...distances)) + 1;
}

const headingOnThePage = (id: string) => ({
  depth: 2,
  value: id,
  id,
  getNode: (): HTMLElement => {
    throw new Error("the kernel asks for no element.");
  },
});

export function tableOfContentsSuccessors(
  vars: Vars,
  shown: typeof shownHeadings = shownHeadings,
): Successor[] {
  const page = listIn(vars.page);
  const read = booleanIn(vars.read, where);
  const top = numberIn(vars.top, where);
  const initial = initialOf(vars);
  const list = (headings: readonly string[] | undefined, readFirst = headings ?? []) =>
    shown({
      initial,
      read: headings && {
        headings: headings.map(headingOnThePage),
        joined: headingsAtPlaces(initial, readFirst.map(headingOnThePage)),
      },
    });
  const keyOf = ({ key }: { readonly key: string | number }) =>
    typeof key === "number" ? String(key + 1) : key;
  const controls = list(read ? listIn(vars.shown) : undefined);
  const texts = controls.map(({ data }) => data.value);

  const scrolled = (to: number) => ({
    top: to,
    active: read && to !== top ? nearestIn(texts, page, to) : vars.active,
  });
  const nameOf = (control: (typeof controls)[number], isRead: boolean) =>
    isRead ? control.data.value : keyOf(control);
  const readNow = (): Successor => {
    const next = list(page, read ? texts : page);
    const values = next.map(({ data }) => data.value);
    const focused = controls.find((control) => nameOf(control, read) === vars.focus);
    const kept = next.find((control) => focused !== undefined && control.key === focused.key);
    return {
      label: read ? "reinitialize" : "firstRead",
      to: {
        ...vars,
        read: true,
        shown: values,
        active: nearestIn(values, page, top),
        focus: kept === undefined ? nowhere : nameOf(kept, true),
      },
    };
  };
  const press = (label: string, at: number): Successor[] => {
    if (at >= controls.length) return [];
    const node = nodeOf(texts[at], at, page);
    const moved = read && node !== undefined ? scrolled(positionOf(node)) : {};
    return [{ label, to: { ...vars, focus: nameOf(controls[at], read), ...moved } }];
  };
  const change = (heading: string): Successor => {
    const isOnPage = page.includes(heading);
    const rest = everyHeading.filter((each) =>
      each === heading ? !isOnPage : page.includes(each),
    );
    return {
      label: `${isOnPage ? "leave" : "appear"}${heading.toUpperCase()}`,
      to: { ...vars, page: rest },
    };
  };
  return [
    readNow(),
    { label: "scroll", to: { ...vars, ...scrolled(1 - top) } },
    ...everyHeading.map(change),
    ...press("pressFirst", 0),
    ...press("pressSecond", 1),
  ];
}

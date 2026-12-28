import type { ListedOptions } from "#/src/combobox-states.ts";

type QueryRoot = Document | ShadowRoot | Element;

function shadowRootsIn(root: QueryRoot): ShadowRoot[] {
  return [...root.querySelectorAll("*")].flatMap(({ shadowRoot }) => shadowRoot ?? []);
}

function elementWithId(id: string, root: Document | ShadowRoot): HTMLElement | undefined {
  const here = root.getElementById(id);
  if (here !== null) return here;
  for (const inner of shadowRootsIn(root)) {
    const found = elementWithId(id, inner);
    if (found !== undefined) return found;
  }
  return undefined;
}

function optionsIn(root: QueryRoot): HTMLElement[] {
  return [
    ...root.querySelectorAll<HTMLElement>("[data-combobox-option]"),
    ...shadowRootsIn(root).flatMap(optionsIn),
  ];
}

export function listBeside(
  target: HTMLElement | undefined,
  listId: string | null,
): HTMLElement | undefined {
  if (listId === null) return undefined;
  const root = target?.getRootNode();
  return elementWithId(listId, root instanceof ShadowRoot ? root : document);
}

const marks = {
  active: "data-combobox-active",
  selected: "data-combobox-selected",
  disabled: "data-combobox-disabled",
} as const;

export type ListedElements = ListedOptions & {
  readonly elements: readonly HTMLElement[];
  readonly indexOf: (mark: "active" | "selected") => number;
  readonly textOf: (index: number) => string;
};

export function listedIn(list: HTMLElement | undefined): ListedElements {
  const elements = list === undefined ? [] : optionsIn(list);
  return {
    elements,
    total: elements.length,
    isDisabled: (index) => elements[index]?.hasAttribute(marks.disabled) ?? false,
    textOf: (index) => elements[index]?.textContent ?? "",
    indexOf: (mark) => elements.findIndex((element) => element.hasAttribute(marks[mark])),
  };
}

export function moveMark({ elements }: ListedElements, to: HTMLElement | undefined): void {
  for (const element of elements) {
    if (element !== to) element.removeAttribute(marks.selected);
  }
  to?.setAttribute(marks.selected, "true");
}

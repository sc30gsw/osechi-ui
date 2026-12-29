import { type ColumnWindow, columnWindow } from "#/src/cascader-window.ts";
import { createEffect, createMemo, createUniqueId, untrack } from "solid-js";
import {
  type CascaderNode,
  type CascaderPath,
  listedNodes,
  pathOf,
  pathOfKey,
} from "#/src/cascader-data.ts";
import {
  answerToChoice,
  type CascaderMove,
  pathOnceMoved,
  placeOf,
} from "#/src/cascader-states.ts";
import { noOption } from "#/src/combobox-states.ts";
import { type ComboboxStore, createKept } from "#/src/combobox-store.ts";
import { typesThrough } from "#/src/combobox-typed.ts";
import type { SelectStore } from "#/src/create-select.ts";

type Steps = {
  readonly path?: CascaderPath;
  readonly byKeys: boolean;
  readonly back?: number;
};

type CascaderSetup = {
  readonly select: SelectStore;
  readonly nodes: () => readonly CascaderNode[];
  readonly isFlat: () => boolean;
  readonly mostLevels: () => number;
  readonly changeOnSelect: () => boolean;
  readonly submit: (node: CascaderNode, staysOpen: boolean) => void;
};

export type CascaderStore = {
  readonly field: ComboboxStore;
  readonly columns: () => readonly (readonly CascaderNode[])[];
  readonly along: () => readonly CascaderNode[];
  readonly path: () => CascaderPath;
  readonly current: () => CascaderNode | undefined;
  readonly isByKeys: () => boolean;
  readonly window: () => ColumnWindow;
  readonly showEarlier: () => void;
  readonly showLater: () => void;
  readonly idOf: (node: CascaderNode) => string;
  readonly columnId: (level: number) => string;
  readonly choose: (node: CascaderNode) => void;
  readonly hoverOver: (path: CascaderPath) => void;
  readonly usePointer: () => void;
  readonly followTheValue: () => void;
  readonly hearKey: (event: KeyboardEvent, isRightToLeft: boolean) => void;
};

export function createCascaderStore(setup: CascaderSetup): CascaderStore {
  const { select, nodes, isFlat, submit } = setup;
  const id = createUniqueId();
  const steps = createKept<Steps>({ byKeys: false });
  let isOpenedHere = false;
  let opensFrom: "first" | "last" = "first";

  const pathFrom = ({ path }: Steps, key: string | null): CascaderPath =>
    path ?? pathOfKey(key) ?? [];
  const path = createMemo(() => pathFrom(steps.shown(), select.value()));
  const place = createMemo(() => placeOf(nodes(), path()));
  const pathNow = () => pathFrom(steps.now(), select.getValue());
  const placeNow = () => untrack(() => placeOf(nodes(), pathNow()));
  const isFlatNow = () => untrack(isFlat);
  const current = () => place().current;
  const window = () =>
    columnWindow(place().columns.length, setup.mostLevels(), steps.shown().back ?? 0);

  const idOf = (node: CascaderNode) => `${id}-option-${node.place.join("-")}`;
  const columnId = (level: number) => `${id}-column-${level}`;

  const goBy = (to: CascaderMove): string | null => {
    steps.keep({ path: pathOnceMoved(untrack(nodes), pathNow(), to), byKeys: true });
    const node = placeNow().current;
    return node === undefined ? null : idOf(node);
  };
  const choose = (node: CascaderNode, byKeys: boolean) => {
    if (node.disabled) return;
    if (isFlatNow()) {
      steps.keep({ path: pathOf(node), byKeys });
      submit(node, false);
      return;
    }
    const answer = answerToChoice(node, untrack(setup.changeOnSelect));
    steps.keep({ path: answer.path, byKeys });
    if (answer.submits) submit(node, answer.staysOpen);
  };
  const chooseCurrent = () => {
    const node = placeNow().current;
    if (node !== undefined) choose(node, true);
  };

  createEffect(select.dropdownOpened, (opened) => {
    if (opened && !isOpenedHere) steps.keep({ byKeys: false });
    isOpenedHere = false;
  });

  const openDropdown: ComboboxStore["openDropdown"] = (eventSource) => {
    const byKeys = eventSource === "keyboard";
    if (select.isDropdownOpened()) steps.keep({ ...steps.now(), byKeys });
    else {
      isOpenedHere = true;
      steps.keep({ byKeys });
    }
    select.openDropdown(eventSource);
  };
  const either =
    <Args extends unknown[], Result>(
      inTheList: (...args: Args) => Result,
      inTheColumns: (...args: Args) => Result,
    ) =>
    (...args: Args) =>
      isFlatNow() ? inTheList(...args) : inTheColumns(...args);

  const field = typesThrough(
    {
      ...select,
      openDropdown,
      toggleDropdown: (eventSource) => {
        if (!select.isDropdownOpened()) openDropdown(eventSource);
        else if (eventSource === "keyboard" && !isFlatNow()) chooseCurrent();
        else select.closeDropdown(eventSource);
      },
      listId: () => {
        if (isFlat()) return select.listId();
        const { start, end } = window();
        return Array.from({ length: end - start }, (_, index) => columnId(start + index)).join(" ");
      },
      getListId: either(select.getListId, () => columnId(placeNow().level)),
      selectedOptionIndex: () =>
        isFlat() ? select.selectedOptionIndex() : steps.shown().byKeys ? place().index : noOption,
      getSelectedOptionIndex: either(select.getSelectedOptionIndex, () => placeNow().index),
      selectedOptionId: () => {
        if (isFlat()) return select.selectedOptionId();
        const node = current();
        return steps.shown().byKeys && node !== undefined ? idOf(node) : null;
      },
      getSelectedOptionId: either(select.getSelectedOptionId, () => {
        const node = placeNow().current;
        return steps.now().byKeys && node !== undefined ? idOf(node) : null;
      }),
      selectOption: either(select.selectOption, (index) => {
        const node = placeNow().column[index];
        if (node === undefined || node.disabled) return null;
        steps.keep({ path: pathOf(node), byKeys: true });
        return idOf(node);
      }),
      selectActiveOption: either(select.selectActiveOption, () =>
        pathNow().length === 0 ? goBy(opensFrom) : null,
      ),
      selectFirstOption: either(select.selectFirstOption, () => goBy("first")),
      selectLastOption: either(select.selectLastOption, () => goBy("last")),
      selectNextOption: either(select.selectNextOption, () => goBy("next")),
      selectPreviousOption: either(select.selectPreviousOption, () => goBy("previous")),
      clickSelectedOption: either(select.clickSelectedOption, chooseCurrent),
      updateSelectedOptionIndex: either(select.updateSelectedOptionIndex, () => undefined),
    },
    () => {
      if (isFlatNow()) return undefined;
      const { column } = placeNow();
      return { ...listedNodes(column), textOf: (index) => column[index]?.text ?? "" };
    },
  );

  return {
    field,
    columns: () => place().columns,
    along: () => place().along,
    path,
    current,
    isByKeys: () => steps.shown().byKeys,
    window,
    showEarlier: () => {
      const { start } = untrack(window);
      if (start > 0) steps.keep({ ...steps.now(), back: (steps.now().back ?? 0) + 1 });
    },
    showLater: () => {
      steps.keep({ ...steps.now(), back: Math.max(0, (steps.now().back ?? 0) - 1) });
    },
    idOf,
    columnId,
    choose: (node) => choose(node, false),
    hoverOver: (next) => steps.keep({ path: next, byKeys: false }),
    usePointer: () => {
      if (steps.now().byKeys) steps.keep({ ...steps.now(), byKeys: false });
    },
    followTheValue: () => steps.keep({ byKeys: false }),
    hearKey: (event, isRightToLeft) => {
      opensFrom = event.key === "ArrowUp" ? "last" : "first";
      if (event.isComposing || isFlatNow()) return;
      const isForward = event.key === (isRightToLeft ? "ArrowLeft" : "ArrowRight");
      const isBack = event.key === (isRightToLeft ? "ArrowRight" : "ArrowLeft");
      if (select.isDropdownOpened() && (isForward || isBack)) goBy(isForward ? "into" : "back");
      else if (isForward) openDropdown("keyboard");
      else return;
      event.preventDefault();
    },
  };
}

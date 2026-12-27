import { treeRowIn } from "#/src/tree-row.ts";
import type { TreeScrollToOptions } from "#/src/tree-store.ts";

type Pending = {
  readonly value: string;
  readonly options: TreeScrollToOptions;
  readonly waitsForData: boolean;
};

type Nodes = {
  readonly pathTo: (value: string) => string[] | null;
  readonly isExpanded: (value: string) => boolean;
  readonly expandParents: (value: string) => void;
};

function scrollInto(root: HTMLElement, { value, options }: Pending): boolean {
  const item = [...root.querySelectorAll<HTMLElement>('[role="treeitem"]')].find(
    (element) => element.getAttribute("data-value") === value,
  );
  if (item === undefined || item.closest("[hidden]") !== null) return false;
  treeRowIn(item).scrollIntoView({
    block: options.block ?? "nearest",
    behavior: options.behavior ?? "auto",
  });
  return true;
}

export function createTreeScroll({ pathTo, isExpanded, expandParents }: Nodes) {
  let root: HTMLElement | undefined;
  let pending: Pending | undefined;

  const isReachable = (value: string) => pathTo(value)?.slice(0, -1).every(isExpanded) === true;
  const reveal = (value: string, options: TreeScrollToOptions) => {
    const wanted = { value, options, waitsForData: false };
    if (isReachable(value)) {
      pending = root !== undefined && scrollInto(root, wanted) ? undefined : wanted;
    } else if (options.autoExpand !== false) {
      pending = wanted;
      expandParents(value);
    }
  };

  return {
    scrollTo: (value: string, options: TreeScrollToOptions = {}) => {
      pending = undefined;
      if (pathTo(value) !== null) reveal(value, options);
      else if (options.autoExpand !== false) pending = { value, options, waitsForData: true };
    },
    dataChanged: () => {
      if (pending?.waitsForData !== true) return;
      const { value, options } = pending;
      pending = undefined;
      if (pathTo(value) !== null) reveal(value, options);
    },
    registerRoot: (element: HTMLElement) => {
      root = element;
      return () => {
        if (root === element) root = undefined;
      };
    },
    applyPending: () => {
      if (pending === undefined || pending.waitsForData || root === undefined) return;
      if (scrollInto(root, pending) || isReachable(pending.value)) pending = undefined;
    },
  };
}

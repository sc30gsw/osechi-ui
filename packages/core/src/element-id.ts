import { createMutationObserverTarget } from "@osechi/primitives";
import { type Accessor, createEffect, createUniqueId, untrack } from "solid-js";
import { createKept } from "#/src/combobox-store.ts";
import { textId } from "#/src/text-id.ts";

type ElementId = {
  readonly shown: Accessor<string>;
  readonly give: (id: Accessor<unknown>) => void;
  readonly adopt: (element: Element | undefined) => void;
};

export function createElementId(element: Accessor<Element | undefined>): ElementId {
  const generatedId = createUniqueId();
  const own = createKept<string>("");
  const given = createKept<Accessor<unknown> | undefined>(undefined);
  const idFrom = (give: Accessor<unknown> | undefined) =>
    textId(give?.()) ?? (own.shown() || generatedId);
  const adopt = (target: Element | undefined) => {
    if (target === undefined || target.id === generatedId) return;
    if (target.id !== untrack(() => idFrom(given.now()))) own.keep(target.id);
  };
  createEffect(element, adopt);
  createMutationObserverTarget(() => adopt(untrack(element)), { attributeFilter: ["id"] }, element);
  return { shown: () => idFrom(given.shown() ?? given.now()), give: given.keep, adopt };
}

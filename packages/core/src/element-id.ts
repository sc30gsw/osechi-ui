import { type Accessor, createEffect, createUniqueId } from "solid-js";
import { createKept } from "#/src/combobox-store.ts";

type ElementId = {
  readonly shown: Accessor<string>;
  readonly adopt: (element: Element) => void;
};

export function createElementId(element: Accessor<Element | undefined>): ElementId {
  const generatedId = createUniqueId();
  const written = createKept<string>("");
  const adopt = ({ id }: Element) => written.keep(id);
  createEffect(element, (target) => {
    if (target === undefined) return undefined;
    const readBack = () => {
      if (target.id !== generatedId) adopt(target);
    };
    readBack();
    const observer = new MutationObserver(readBack);
    observer.observe(target, { attributeFilter: ["id"] });
    return () => observer.disconnect();
  });
  return { shown: () => written.shown() || generatedId, adopt };
}

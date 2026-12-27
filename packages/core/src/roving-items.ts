import type { ComponentProps } from "@solidjs/web";
import type { Accessor } from "solid-js";
import { createRovingFocus, definePrimitive, selects, usePrimitive } from "#/src/headless.ts";

type RovingState = { focused: string | null };
type ItemProps = { value: string };

const rovingItems = definePrimitive({
  name: "roving-items",
  state: (): RovingState => ({ focused: null }),
  api: (context) => ({
    roving: createRovingFocus<RovingState, ItemProps>(context, { slot: "item", key: "focused" }),
  }),
  slots: (slot) => ({
    item: slot<ItemProps>({
      props: { value: "string" },
      selects: selects({ focused: ({ key }) => [key, null] }),
      attrs: (state, part) => ({ tabindex: part.api.roving.tabIndex(state, part) }),
      on: {
        keydown: (event, { el, api }) => {
          if (el) api.roving.keydown(event, el);
        },
      },
      bind: (el, part) => part.api.roving.bind(el, part),
    }),
  }),
});

type RovingItemAttributes = Pick<ComponentProps<"tr">, "onKeyDown" | "ref" | "tabindex">;

/**
 * One tab stop for a list of elements. The up and down arrows, Home and End move focus over them.
 * Call the result once for each element, with the key that the element keeps.
 */
export function createRovingItems(): (key: Accessor<string>) => RovingItemAttributes {
  const list = usePrimitive(rovingItems, () => ({}));
  return (key) => list.slot("item", () => ({ value: key() }));
}

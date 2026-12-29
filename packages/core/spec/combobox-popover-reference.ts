import { pickButton } from "#/spec/combobox-reference.ts";
import { unbuilt } from "#/spec/fixtures.ts";
import type { Node, Props } from "#/spec/format.ts";

export function comboboxPopover(
  props: Props = {},
  { ofTarget = {}, ofButton = {} }: { readonly ofTarget?: Props; readonly ofButton?: Props } = {},
): Node<"ComboboxPopover"> {
  return unbuilt(
    "ComboboxPopover",
    {
      data: ["Tokyo", "Osaka", "Kyoto"],
      ...props,
      comboboxProps: { withinPortal: false, ...Object(props["comboboxProps"]) },
    },
    [unbuilt("ComboboxPopoverTarget", ofTarget, [pickButton(ofButton)])],
  );
}

export const openComboboxPopover = (props: Props = {}): Node<"ComboboxPopover"> =>
  comboboxPopover({ defaultDropdownOpened: true, ...props });

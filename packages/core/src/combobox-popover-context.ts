import { type Accessor, createContext } from "solid-js";
import { requiredContext } from "#/src/parent-context.ts";

type ComboboxPopoverContextValue = {
  readonly label: Accessor<string | undefined>;
  readonly targetId: Accessor<string>;
  readonly giveTargetId: (id: Accessor<unknown>) => void;
};

export const ComboboxPopoverContext = createContext<ComboboxPopoverContextValue | null>(null);

export const useComboboxPopover = requiredContext(ComboboxPopoverContext, "ComboboxPopover");

import type { ButtonProps, CloseButtonProps, ModalProps, PopoverProps } from "@osechi/core";
import type { InputBaseOwnProps } from "@osechi/core/authoring";
import type { ClearSectionMode } from "#/src/internal-clear-section.tsx";

export type PickerDropdownType = "popover" | "modal";

/** What every input with a dropdown of dates takes. */
export type DatesInputSharedProps = {
  /** The props of the `Popover` of the dropdown. */
  popoverProps?: Omit<PopoverProps, "children">;
  /** Shows a button that empties the input, while it has a value. */
  clearable?: boolean;
  /** What the right section shows: the clear button and `rightSection`, or only one of them. */
  clearSectionMode?: ClearSectionMode;
  /** The props of the clear button. */
  clearButtonProps?: CloseButtonProps;
  /** Keeps the value as it is, and the dropdown closed. */
  readOnly?: boolean;
  /** Shown while nothing is picked. */
  placeholder?: string;
  /** The `name` of the hidden input that carries the dates in a form. */
  name?: string;
  /** The `form` of the hidden input. */
  form?: string;
};

/** What every picker input takes of its dropdown and its button. */
export type PickerInputSharedProps = Omit<InputBaseOwnProps, "inputSize" | "multiline"> &
  DatesInputSharedProps & {
    /** Where the calendar opens: beside the input, or in a modal over the page. */
    dropdownType?: PickerDropdownType;
    /** The props of the `Modal` of the dropdown. */
    modalProps?: Omit<ModalProps, "children" | "opened">;
    /** What the button says that takes the dates picked in a modal, that of the `DatesProvider` unless given. */
    submitButtonLabel?: string;
    /** The props of that button. */
    submitButtonProps?: ButtonProps;
    /** Called each time the dropdown closes. */
    onDropdownClose?: () => void;
  };

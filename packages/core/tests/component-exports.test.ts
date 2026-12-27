import { expect, test } from "vite-plus/test";
import { builtComponents, componentExports, library } from "#/tests/built-library.ts";

const builtByName: Record<string, unknown> = library;

test(
  "the components the library exports are the exports whose call signatures the type checker gives the JSX element type as return type: every built component, the provider, the colour-scheme script, CheckIcon, CloseIcon, RadioIcon, CopyButton, Transition, Portal, OptionalPortal, FocusTrap, FocusTrapInitialFocus, DirectionProvider, DatesProvider, ModalStack, Popover, PopoverTarget, Combobox, its three targets and its hidden input and the status parts of Dropzone, and no other export",
  { tags: ["rule:components-library-exports"] },
  () => {
    expect(new Set(componentExports().map((name) => builtByName[name]))).toEqual(
      new Set([
        ...builtComponents.map((name) => builtByName[name]),
        library.OsechiProvider,
        library.ColorSchemeScript,
        library.CheckIcon,
        library.CloseIcon,
        library.RadioIcon,
        library.CopyButton,
        library.Transition,
        library.Portal,
        library.OptionalPortal,
        library.FocusTrap,
        library.FocusTrapInitialFocus,
        library.DirectionProvider,
        library.DatesProvider,
        library.ModalStack,
        library.Popover,
        library.PopoverTarget,
        library.Combobox,
        library.ComboboxTarget,
        library.ComboboxEventsTarget,
        library.ComboboxDropdownTarget,
        library.ComboboxHiddenInput,
        library.DropzoneAccept,
        library.DropzoneReject,
        library.DropzoneIdle,
      ]),
    );
  },
);

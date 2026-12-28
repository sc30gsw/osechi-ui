import { expect, test } from "vite-plus/test";
import { builtComponents, componentExports, library } from "#/tests/built-library.ts";

const builtByName: Record<string, unknown> = library;

test(
  "the components the library exports are the exports whose call signatures the type checker gives the JSX element type as return type: every built component, the provider, the colour-scheme script, CheckIcon, CloseIcon, RadioIcon, CopyButton, Transition, Portal, OptionalPortal, FileSize, FocusTrap, FocusTrapInitialFocus, DirectionProvider, DatesProvider, ModalStack, Popover, PopoverTarget, PopoverContextMenu and the status parts of Dropzone, and no other export",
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
        library.FileSize,
        library.FocusTrap,
        library.FocusTrapInitialFocus,
        library.DirectionProvider,
        library.DatesProvider,
        library.ModalStack,
        library.Popover,
        library.PopoverTarget,
        library.PopoverContextMenu,
        library.DropzoneAccept,
        library.DropzoneReject,
        library.DropzoneIdle,
        library.DropzoneUploading,
      ]),
    );
  },
);

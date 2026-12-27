import { expect, test } from "vite-plus/test";
import { builtComponents, componentExports, library } from "#/tests/built-library.ts";

const builtByName: Record<string, unknown> = library;

test(
  "every export whose call signatures the type checker gives the JSX element type as return type is a built component or one of the exports listed here, and no other export is",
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
        library.TableDataRenderer,
        library.DropzoneAccept,
        library.DropzoneReject,
        library.DropzoneIdle,
        library.DropzoneUploading,
      ]),
    );
  },
);

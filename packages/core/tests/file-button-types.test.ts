import { expectTypeOf, test } from "vite-plus/test";
import type { FileButtonProps } from "#/src/file-button.tsx";

type InputProps = NonNullable<FileButtonProps["inputProps"]>;

test("inputProps of FileButton takes no type, value or selection, because the browser throws when a file input is given a value or a selection", () => {
  type Refused = "type" | "value" | "prop:value" | "prop:selectionStart" | "prop:selectionEnd";
  expectTypeOf<Extract<keyof InputProps, Refused>>().toBeNever();
  expectTypeOf<{ title: string; ref: (input: HTMLInputElement) => void }>().toExtend<InputProps>();
});

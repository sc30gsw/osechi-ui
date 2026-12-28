import { expectTypeOf, test } from "vite-plus/test";
import type { FileButtonProps } from "#/src/file-button.tsx";

type InputProps = NonNullable<FileButtonProps["inputProps"]>;

test("inputProps of FileButton takes no type, and no value or selection, which a file input throws at", () => {
  type Refused = "type" | "value" | "prop:selectionStart" | "prop:selectionEnd";
  expectTypeOf<Extract<keyof InputProps, Refused>>().toBeNever();
  expectTypeOf<NonNullable<InputProps["prop:value"]>>().toBeNever();
  expectTypeOf<{ title: string; ref: (input: HTMLInputElement) => void }>().toExtend<InputProps>();
});

import { expectTypeOf, test } from "vite-plus/test";
import type { FileInputProps } from "#/src/FileInput.tsx";

type Heard<Multiple extends boolean> = Parameters<
  NonNullable<FileInputProps<Multiple>["onChange"]>
>[0];

test("FileInput takes and gives a file or null, and with multiple an array", () => {
  expectTypeOf<Heard<false>>().toEqualTypeOf<File | null>();
  expectTypeOf<Heard<true>>().toEqualTypeOf<File[]>();
  expectTypeOf<FileInputProps<true>["value"]>().toEqualTypeOf<File[] | undefined>();
});

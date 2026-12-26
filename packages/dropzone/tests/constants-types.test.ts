import { expectTypeOf, test } from "vite-plus/test";
import { ErrorCode } from "#/src/index.ts";

test("ErrorCode is also the type of its values", () => {
  expectTypeOf(ErrorCode.FileTooLarge).toExtend<ErrorCode>();
  expectTypeOf<ErrorCode>().toEqualTypeOf<
    "file-invalid-type" | "file-too-large" | "file-too-small" | "too-many-files"
  >();
});

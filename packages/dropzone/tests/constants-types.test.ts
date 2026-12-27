import { expectTypeOf, test } from "vite-plus/test";
import { ErrorCode } from "#/dist/index.js";

test("ErrorCode is also the type of its values", () => {
  expectTypeOf(ErrorCode.FileTooLarge).toExtend<ErrorCode>();
  expectTypeOf<ErrorCode>().toEqualTypeOf<
    "file-invalid-type" | "file-too-large" | "file-too-small" | "too-many-files"
  >();
});

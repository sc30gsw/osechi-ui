import type { ClearSectionMode } from "#/src/field-right-section.tsx";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import type { LoaderProps } from "#/src/Loader.tsx";
import { scaled } from "#/src/scale.ts";

type LoadingField = Pick<
  InputFieldProps,
  "loaderProps" | "loading" | "loadingPosition" | "size"
> & {
  readonly clearSectionMode?: ClearSectionMode;
};

type LoaderBesideClear = {
  readonly loader: () => LoaderProps | undefined;
  readonly width: () => string | undefined;
  readonly input: Pick<InputFieldProps, "loadingPosition">;
};

const atNoSideOfInput = "beside-clear" as "right";

const roomForTheClearButton: Readonly<Record<string, string>> = {
  xs: "0.75rem",
  sm: "1rem",
  md: "1.375rem",
  lg: "1.75rem",
  xl: "2.375rem",
};

export function widthBesideClear(size: unknown): string {
  return scaled(`calc(var(--input-height) + ${roomForTheClearButton[String(size)] ?? "1rem"})`);
}

/**
 * Keeps the clear button of a field while its loader is at the right.
 * @param field The props of the field.
 * @param showsClear Whether the clear button is shown.
 * @returns The props of the loader that the field draws beside the button, the width that holds both, and what to give to the `Input`, which then draws no loader of its own.
 */
export function createLoaderBesideClear(
  field: LoadingField,
  showsClear: () => boolean,
): LoaderBesideClear {
  const isBeside = () => field.loading === true && field.loadingPosition !== "left" && showsClear();
  return {
    loader: () =>
      isBeside()
        ? {
            size: "calc(var(--input-height, var(--osechi-control-height-sm)) / 2)",
            ...field.loaderProps,
          }
        : undefined,
    width: () =>
      isBeside() && field.clearSectionMode === "both" ? widthBesideClear(field.size) : undefined,
    input: {
      get loadingPosition() {
        return isBeside() ? atNoSideOfInput : field.loadingPosition;
      },
    },
  };
}

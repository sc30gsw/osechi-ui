import type { ClearSectionMode } from "#/src/field-right-section.tsx";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import type { LoaderProps } from "#/src/Loader.tsx";

type LoadingField = Pick<InputFieldProps, "loaderProps" | "loading" | "loadingPosition"> & {
  readonly clearSectionMode?: ClearSectionMode;
};

type LoaderBesideClear = {
  readonly loader: () => LoaderProps | undefined;
  readonly width: () => string | undefined;
  readonly input: Pick<InputFieldProps, "loadingPosition">;
};

const atNoSideOfInput = "beside-clear" as "right";

export const widthOfTwoSections = "calc(var(--input-height) * 2)";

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
    width: () => (isBeside() && field.clearSectionMode === "both" ? widthOfTwoSections : undefined),
    input: {
      get loadingPosition() {
        return isBeside() ? atNoSideOfInput : field.loadingPosition;
      },
    },
  };
}

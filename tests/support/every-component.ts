import { libraryComponentProps } from "#/scripts/component-props.ts";

export const libraryAnalysisTimeout = 120_000;

export function analyseTheLibrary(): void {
  libraryComponentProps();
}

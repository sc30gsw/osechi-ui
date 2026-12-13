import { beforeAll } from "vite-plus/test";
import { libraryComponentProps } from "#/scripts/component-props.ts";

export const libraryAnalysisTimeout = 120_000;

export function analyseTheLibraryFirst(): void {
  beforeAll(() => {
    libraryComponentProps();
  }, libraryAnalysisTimeout);
}

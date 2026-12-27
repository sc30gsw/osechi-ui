import {
  constructTable,
  type RowData,
  type Table,
  type TableFeatures,
  type TableOptions,
} from "#/src/internal-table-core.ts";
import { untrack } from "solid-js";
import { liveOptions } from "#/src/internal-live-options.ts";
import { createSolidReactivity } from "#/src/internal-reactivity.ts";

type LiveTableOptions = {
  given: () => object;
  passed: () => object | undefined;
};

export function createLiveTable<Features extends TableFeatures, Data extends RowData>(
  features: Features,
  sources: LiveTableOptions,
): Table<Features, Data> {
  const options = liveOptions({ data: [], columns: [] }, [sources.given, sources.passed]);
  const table = untrack(() =>
    constructTable({
      data: [],
      columns: [],
      manualExpanding: true,
      manualFiltering: true,
      manualGrouping: true,
      manualPagination: true,
      manualSorting: true,
      features: { ...features, coreReactivityFeature: createSolidReactivity() },
      initialState: Reflect.get(options, "initialState"),
    } as unknown as TableOptions<Features, Data>),
  );
  return Object.assign(table, {
    options: liveOptions(table.options, [sources.given, sources.passed]),
  });
}

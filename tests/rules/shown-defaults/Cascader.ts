import type * as Library from "#/packages/core/src/index.ts";

export const cascaderDefaults = {
  Cascader: {
    allowDeselect: "true",
    changeOnSelect: "false",
    checkIconPosition: '"right"',
    clearSectionMode: '"both"',
    clearable: "false",
    expandTrigger: '"click"',
    maxDisplayedLevels: "3",
    maxDropdownHeight: "260",
    nextLevelsControlLabel: '"Show next levels"',
    openOnFocus: "true",
    previousLevelsControlLabel: '"Show previous levels"',
    readOnly: "false",
    rightSectionPointerEvents: '"none"',
    safeAreaPolygon: "true",
    searchable: "false",
    separator: '"/"',
    size: '"sm"',
    withCheckIcon: "true",
    withColumns: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };

export type Tab = 0 | 1 | 2 | 3;

export type Size = 2 | 3 | 4;

export const tabs: Tab[] = [0, 1, 2, 3];

export function tabAt(index: number): Tab {
  return index as Tab;
}

export function isATabOrNone(tab: number | null | undefined): boolean {
  return tab === null || tab === undefined || tabs.some((each) => each === tab);
}

export const dataGridExpansionId = "grid-of-rows-that-open";

export const dataGridExpansionNames = {
  tinted: "Tint the open rows",
  byPress: "Open a row by a press on it",
  lines: "Lines between the folders",
  panels: "People to open",
  folders: "Folders in folders",
} as const;

export type Folder = {
  readonly path: string;
  readonly name: string;
  readonly files: number;
  readonly children?: readonly Folder[];
};

export const folders: readonly Folder[] = [
  {
    path: "src",
    name: "src",
    files: 12,
    children: [
      {
        path: "src/parts",
        name: "parts",
        files: 8,
        children: [{ path: "src/parts/table", name: "table", files: 5 }],
      },
      { path: "src/pages", name: "pages", files: 4 },
    ],
  },
  { path: "docs", name: "docs", files: 3 },
];

export const listHooksNames = {
  toolbar: "Text style",
  tabStop: "list-hooks-tab-stop",
  disablesItalic: "Disable Italic",
  pages: "Pages",
  shownPage: "list-hooks-page",
  previous: "Previous page",
  next: "Next page",
  first: "First",
  last: "Last",
  everyRow: "Every row of this page",
  selected: "list-hooks-selected",
  clear: "Clear the selection",
} as const;

export const textStyles = ["Bold", "Italic", "Underline", "Strikethrough"] as const;

const rowsPerPage = 3;

export const pageCount = 10;

export function rowsOn(page: number): string[] {
  const before = (page - 1) * rowsPerPage;
  return Array.from({ length: rowsPerPage }, (_, index) => `Invoice ${before + index + 1}`);
}

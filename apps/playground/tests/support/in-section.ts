export function inSection<Result>(page: { locator(selector: string): Result }, id: string): Result {
  if (id.trim() === "") {
    throw new Error("inSection requires a non-empty section id.");
  }
  const escaped = id.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
  return page.locator(`[id="${escaped}"]`);
}

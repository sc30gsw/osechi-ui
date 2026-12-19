export function callsOnClose(reason: string, closeOnEscape: boolean): boolean {
  return reason !== "escape-key" || closeOnEscape;
}

export function mountsContent(keepMounted: boolean, shown: boolean): boolean {
  return keepMounted || shown;
}

export function hearEscape(
  pressed: (event: KeyboardEvent) => void,
  { beforeThePage = false } = {},
): () => void {
  const heard = new AbortController();
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && !event.isComposing) pressed(event);
    },
    { capture: beforeThePage, signal: heard.signal },
  );
  return () => heard.abort();
}

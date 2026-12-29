export function hearEscape(pressed: () => void): () => void {
  const heard = new AbortController();
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && !event.isComposing) pressed();
    },
    heard,
  );
  return () => heard.abort();
}

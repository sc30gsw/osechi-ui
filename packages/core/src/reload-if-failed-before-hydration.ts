export function reloadIfFailedBeforeHydration(image: unknown) {
  if (!(image instanceof HTMLImageElement) || !image.complete || image.naturalWidth > 0) return;
  const src = image.getAttribute("src");
  if (src !== null) image.setAttribute("src", src);
}

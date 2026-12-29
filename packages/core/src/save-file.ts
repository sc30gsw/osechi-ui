const urlLifetime = 1000;

export function saveFile(
  content: Blob | string,
  { name, type }: { name: string | undefined; type: string | undefined },
): void {
  const blob =
    typeof content === "string" ? new Blob([content], type === undefined ? {} : { type }) : content;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name ?? (blob instanceof File ? blob.name : "");
  link.rel = "noopener";
  link.style.display = "none";
  link.addEventListener("click", (event) => event.stopPropagation());
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), urlLifetime);
}

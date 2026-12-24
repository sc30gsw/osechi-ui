export async function atHash(hash: string): Promise<void> {
  const before = window.location.hash;
  window.location.hash = hash;
  if (window.location.hash === before) return;
  await new Promise((resolve) => {
    window.addEventListener("hashchange", resolve, { once: true });
  });
}

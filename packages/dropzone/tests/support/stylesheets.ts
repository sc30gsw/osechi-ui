const stylesheets = ["../../../core/dist/styles.css", "../../dist/styles.css"].map((path) => {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL(path, import.meta.url).href;
  return link;
});
await Promise.all(
  stylesheets.map(
    (link) =>
      new Promise((resolve, reject) => {
        link.addEventListener("load", resolve);
        link.addEventListener("error", reject);
        document.head.append(link);
      }),
  ),
);

export {};

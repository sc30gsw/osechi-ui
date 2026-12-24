const builtStylesheets = ["../../../core/dist/styles.css", "../../dist/styles.css"];

export function builtStylesheetLoaded() {
  return Promise.all(
    builtStylesheets.map((path) => {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = new URL(path, import.meta.url).href;
      return new Promise((resolve, reject) => {
        stylesheet.addEventListener("load", resolve);
        stylesheet.addEventListener("error", reject);
        document.head.append(stylesheet);
      });
    }),
  );
}
